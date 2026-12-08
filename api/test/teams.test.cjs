const { test } = require("node:test");
const assert = require("node:assert/strict");
const database = require("../dist/database.js");
const { acceptInvite, createTeam, listTeams, scoreMembers, TeamError } = require("../dist/teams.js");

test("team creation and joining use the same membership cap", async () => {
  const player = { tenantId: "01234567-0123-0123-0123-0123456789ab", objectId: "01234567-0123-0123-0123-0123456789ac" };
  const team = "01234567-0123-0123-0123-0123456789ad";
  const invitation = "a".repeat(43);
  const atLimit = error => error instanceof TeamError && error.status === 409 && error.code === "team_limit_reached";
  const results = [
    { atLimit: false },
    { atLimit: true },
    { id: team, atLimit: true },
    { id: team, atLimit: false },
    { id: null, atLimit: false },
  ];
  const statements = [];
  const original = database.withDatabase;
  database.withDatabase = async operation => operation({
    request: () => {
      const inputs = {};
      return {
        input(name, type, value) { inputs[name] = value; return this; },
        async query(statement) {
          if (statement.includes("ORDER BY t.name")) return { recordset: [{ id: team }] };
          statements.push(statement);
          assert.equal(inputs.teamLimit, 5);
          assert.equal(inputs.tenant, player.tenantId);
          assert.equal(inputs.object, player.objectId);
          return { recordset: [results.shift()] };
        },
      };
    },
  });
  try {
    assert.deepEqual(await listTeams(player), { teams: [{ id: team }], teamLimit: 5 });
    assert.equal((await createTeam(player, "Fifth team")).name, "Fifth team");
    await assert.rejects(createTeam(player, "Sixth team"), atLimit);
    await assert.rejects(acceptInvite(player, invitation), atLimit);
    assert.deepEqual(await acceptInvite(player, invitation), { id: team });
    await assert.rejects(acceptInvite(player, invitation), { status: 404, code: "invalid_invite" });
    for (const statement of statements) {
      const transaction = statement.indexOf("BEGIN TRANSACTION");
      const playerLock = statement.indexOf("dbo.Profiles WITH (UPDLOCK, HOLDLOCK)");
      const membershipCount = statement.indexOf("SELECT COUNT(*) FROM dbo.Members WHERE tenant_id=@tenant AND object_id=@object");
      const insert = statement.indexOf("INSERT dbo.Members");
      const commit = statement.indexOf("COMMIT TRANSACTION");
      assert.ok(transaction >= 0 && transaction < playerLock && playerLock < membershipCount && membershipCount < insert && insert < commit);
    }
    assert.ok(statements[2].indexOf("IF NOT EXISTS (SELECT 1 FROM dbo.Members") < statements[2].indexOf("SELECT COUNT(*)"));
    assert.equal(results.length, 0);
  } finally { database.withDatabase = original; }
});

test("today is hidden until the viewer has played and ties share ranks", () => {
  const rows = [
    { tenant_id: "t", object_id: "a", nickname: "Anna", puzzle_id: "2024-06-03", attempts: 2 },
    { tenant_id: "t", object_id: "a", nickname: "Anna", puzzle_id: "2024-06-04", attempts: 1 },
    { tenant_id: "t", object_id: "b", nickname: "Bruno", puzzle_id: "2024-06-03", attempts: 2 },
    { tenant_id: "t", object_id: "b", nickname: "Bruno", puzzle_id: "2024-06-04", attempts: null },
    { tenant_id: "t", object_id: "c", nickname: "Carla", puzzle_id: null, attempts: null },
  ];
  const hidden = scoreMembers(rows, "2024-06-04", false);
  assert.deepEqual(hidden.map(member => [member.nickname, member.points, member.rank, member.played, member.attempts]), [
    ["Anna", 5, 1, true, null], ["Bruno", 5, 1, true, null], ["Carla", 0, 3, false, null],
  ]);
  const shown = scoreMembers(rows, "2024-06-04", true);
  assert.equal(shown[0].points, 11);
  assert.equal(shown[0].attempts, 1);
  assert.equal(shown[1].played, true);
  assert.equal(shown[1].attempts, null);
});
