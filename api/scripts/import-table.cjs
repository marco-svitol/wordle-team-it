const assert = require("node:assert/strict");
const {
  AzureTableStore, directory, inviteKey, memberPrefix, profileKey, readyKey,
  resultPartition, statusOf, tableClient, teamKey,
} = require("../dist/table-store");

function hex(buffer) { return buffer.toString("hex"); }
function instant(value) {
  const [whole, fraction = ""] = value.split(".");
  return whole + "." + fraction.padEnd(7, "0") + "Z";
}

function buildRows([profiles, teams, members, invites, results]) {
  const players = new Map(profiles.map(profile => [hex(profile.player_id), {
    partitionKey: directory, rowKey: profileKey(hex(profile.player_id)),
    nickname: profile.nickname, team: "", membership: "",
  }]));
  const memberships = members.map(row => {
    const player = hex(row.player_id), team = row.team_id.toLowerCase();
    const profile = players.get(player);
    assert.ok(profile && !profile.team, "A player has multiple memberships. Resolve them in SQL before copying.");
    profile.team = team;
    profile.membership = "import-" + team + "-" + player;
    return {
      partitionKey: directory, rowKey: memberPrefix(team) + player, player, nickname: profile.nickname,
      membership: profile.membership, joinedAt: instant(row.joined_at),
    };
  });

  const occupied = new Set(memberships.map(row => players.get(row.player).team));
  for (const team of teams) {
    if (occupied.has(team.id.toLowerCase())) {
      assert.equal(players.get(hex(team.owner_id))?.team, team.id.toLowerCase(), "An occupied SQL team has no active owner.");
    }
  }

  return [
    ...players.values(),
    ...teams.map(row => ({
      partitionKey: directory, rowKey: teamKey(row.id.toLowerCase()), name: row.name,
      owner: hex(row.owner_id), active: players.get(hex(row.owner_id))?.team === row.id.toLowerCase(),
      inviteEpoch: "import",
    })),
    ...memberships,
    ...invites.map(row => ({
      partitionKey: directory, rowKey: inviteKey(hex(row.token_hash)), team: row.team_id.toLowerCase(),
      inviteEpoch: "import", expiresAt: row.expires_at.getTime(),
    })),
    ...results.map(row => ({
      partitionKey: resultPartition(hex(row.player_id)), rowKey: row.puzzle_id,
      attempts: row.attempts ?? 0, createdAt: instant(row.created_at),
    })),
  ];
}

async function importRows(client, rows) {
  const store = new AzureTableStore(client);
  if (await store.get(directory, readyKey)) throw new Error("Table already activated. Import is closed.");
  const key = row => JSON.stringify([row.partitionKey, row.rowKey]);
  const expected = new Map(rows.map(row => [key(row), row]));
  assert.equal(expected.size, rows.length, "Duplicate keys in the import.");
  for await (const actual of client.listEntities()) {
    const row = expected.get(key(actual));
    assert.ok(row, "Table contains entries outside this SQL snapshot.");
    assert.ok(Object.entries(row).every(([name, value]) => actual[name] === value), "Existing entry differs from SQL.");
  }
  for (const row of rows) {
    try { await store.create(row); }
    catch (error) {
      if (statusOf(error) !== 409) throw error;
      const actual = await store.get(row.partitionKey, row.rowKey);
      assert.ok(actual && Object.entries(row).every(([name, value]) => actual[name] === value), "Existing entry differs from SQL.");
    }
  }
  let verified = 0;
  for await (const actual of client.listEntities()) {
    const row = expected.get(key(actual));
    assert.ok(row && Object.entries(row).every(([name, value]) => actual[name] === value), "Verification differs from SQL.");
    verified++;
  }
  assert.equal(verified, rows.length, "Verification count differs from SQL.");
  await store.create({ partitionKey: directory, rowKey: readyKey, schemaVersion: 1 });
}

async function run(mode) {
  if (!["--check", "--apply", "--empty"].includes(mode)) throw new Error("Use --check, --apply or --empty.");
  const client = tableClient(true);
  if (mode === "--empty") {
    await importRows(client, []);
    console.log("Empty table initialized.");
    return;
  }
  if (mode === "--check") {
    // Listing a page distinguishes an existing empty table from a missing table or missing RBAC.
    await client.listEntities().byPage({ maxPageSize: 1 }).next();
    if (await new AzureTableStore(client).get(directory, readyKey)) throw new Error("Table already activated.");
  }
  process.env.SQL_AUTH_MODE = "azure-cli";
  const { withDatabase } = require("../dist/database");
  const cutover = mode === "--apply";
  if (cutover && !process.env.SQL_IDENTITY_NAME) throw new Error("SQL_IDENTITY_NAME is required to verify the SQL write freeze.");
  const source = await withDatabase(async pool => {
    const request = pool.request().input("runtime", process.env.SQL_IDENTITY_NAME ?? "");
    const lock = cutover ? "WITH (TABLOCKX, HOLDLOCK)" : "";
    const { recordsets } = await request.query(`
    ${cutover ? `SET XACT_ABORT ON; BEGIN TRANSACTION;
      IF (SELECT COUNT(*) FROM sys.database_permissions p
        JOIN sys.database_principals u ON u.principal_id=p.grantee_principal_id
        WHERE u.name=@runtime AND p.class=0 AND p.state='D'
          AND p.permission_name IN ('CONNECT', 'INSERT', 'UPDATE', 'DELETE')) <> 4
        THROW 50000, 'Freeze writes from the SQL runtime before importing.', 1;` : ""}

    SELECT player_id, nickname FROM dbo.Profiles ${lock};
    SELECT id, name, owner_id FROM dbo.Teams ${lock};
    SELECT team_id, player_id, CONVERT(varchar(27), joined_at, 126) AS joined_at FROM dbo.Members ${lock};
    SELECT token_hash, team_id, expires_at FROM dbo.Invites ${lock};
    SELECT player_id, CONVERT(varchar(10), puzzle_id, 23) AS puzzle_id, attempts,
      CONVERT(varchar(27), created_at, 126) AS created_at FROM dbo.Results ${lock};
    ${cutover ? "COMMIT;" : ""}
    `);
    return recordsets;
  });
  const rows = buildRows(source);
  const [profiles, teams, members, invites, results] = source.map(set => set.length);
  console.log({ profiles, teams, members, invites, results });
  if (mode === "--apply") {
    await importRows(client, rows);
    console.log(`Verified and activated ${rows.length} entries in Azure Table Storage.`);
  }
}

if (require.main === module) run(process.argv[2]).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
module.exports = { buildRows, importRows };
