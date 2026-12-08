const { test } = require("node:test");
const assert = require("node:assert/strict");
const database = require("../dist/database.js");
const { acceptInvite, createTeam, getProfile, listTeams, previewInvite, scoreMembers, setNickname, teamDetails, TeamError } = require("../dist/teams.js");

test("team creation and joining use the same membership cap", async () => {
  const player = { tenantId: "01234567-0123-0123-0123-0123456789ab", objectId: "01234567-0123-0123-0123-0123456789ac" };
  const team = "01234567-0123-0123-0123-0123456789ad";
  const invitation = "a".repeat(43);
  const atLimit = error => error instanceof TeamError && error.status === 409 && error.code === "team_limit_reached";
  const results = [
    { outcome: "created" },
    { outcome: "team_limit_reached" },
    { id: team, outcome: "team_limit_reached" },
    { id: team, outcome: "accepted" },
    { id: null, outcome: "accepted" },
    { outcome: "profile_required" },
    { id: team, outcome: "profile_required" },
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
    await assert.rejects(acceptInvite(player, invitation), { status: 400, code: "invite_confirmation_required" });
    await assert.rejects(acceptInvite(player, invitation, true), atLimit);
    assert.deepEqual(await acceptInvite(player, invitation, true), { id: team });
    await assert.rejects(acceptInvite(player, invitation, true), { status: 404, code: "invalid_invite" });
    await assert.rejects(createTeam(player, "New player"), { status: 409, code: "profile_required" });
    await assert.rejects(acceptInvite(player, invitation, true), { status: 409, code: "profile_required" });
    for (const statement of statements) {
      const transaction = statement.indexOf("BEGIN TRANSACTION");
      const playerLock = statement.indexOf("dbo.Profiles WITH (UPDLOCK, HOLDLOCK)");
      const membershipCount = statement.indexOf("SELECT COUNT(*) FROM dbo.Members WHERE tenant_id=@tenant AND object_id=@object");
      const insert = statement.indexOf("INSERT dbo.Members");
      const commit = statement.indexOf("COMMIT TRANSACTION");
      assert.ok(transaction >= 0 && transaction < playerLock && playerLock < membershipCount && membershipCount < insert && insert < commit);
    }
    const alreadyMember = statements[2].indexOf("NOT EXISTS (SELECT 1 FROM dbo.Members");
    assert.ok(alreadyMember >= 0 && alreadyMember < statements[2].indexOf("SELECT COUNT(*)"));
    assert.equal(results.length, 0);
  } finally { database.withDatabase = original; }
});

test("first-time profiles have no nickname until saved, and invite preview reads without joining", async () => {
  const player = { tenantId: "tenant", objectId: "object" };
  const token = "a".repeat(43);
  const records = [[], [], [{ nickname: "Ada" }], [{ id: "team", name: "Amici", inviter: "Bruno" }], []];
  const statements = [];
  const original = database.withDatabase;
  database.withDatabase = async operation => operation({
    request: () => ({
      input() { return this; },
      async query(statement) { statements.push(statement); return { recordset: records.shift() }; },
    }),
  });
  try {
    assert.deepEqual(await getProfile(player), { nickname: null });
    assert.deepEqual(await setNickname(player, " Ada "), { nickname: "Ada" });
    assert.deepEqual(await getProfile(player), { nickname: "Ada" });
    assert.deepEqual(await previewInvite(token), { id: "team", name: "Amici", inviter: "Bruno" });
    await assert.rejects(previewInvite(token), { status: 404, code: "invalid_invite" });
    assert.match(statements[1], /INSERT dbo\.Profiles .*VALUES \(@tenant, @object, @nickname\)/);
    assert.match(statements[3], /i\.expires_at > SYSUTCDATETIME\(\)/);
    assert.doesNotMatch(statements[3], /\b(?:INSERT|UPDATE|DELETE)\b/i);
    assert.equal(records.length, 0);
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

test("the results popup can retrieve Sunday's challenge after midnight without using Monday's leaderboard", async () => {
  const player = { tenantId: "tenant", objectId: "player" };
  const team = "01234567-0123-0123-0123-0123456789ab";
  const now = new Date("2026-07-12T22:30:00Z");
  const inputs = {};
  const original = database.withDatabase;
  database.withDatabase = async operation => operation({
    request: () => ({
      input(name, _type, value) { inputs[name] = value; return this; },
      async query(statement) {
        assert.match(statement, /puzzle_id BETWEEN @monday AND @challenge/);
        assert.match(statement, /puzzle_id=@challenge/);
        return { recordsets: [
          [{ id: team, name: "Amici" }],
          [{ played: 1 }],
          [{ tenant_id: "TENANT", object_id: "PLAYER", nickname: "Ada", puzzle_id: "2026-07-12", attempts: 2 }],
        ] };
      },
    }),
  });
  try {
    const data = await teamDetails(player, team, now, "2026-07-12");
    assert.equal(data.today, "2026-07-13");
    assert.equal(data.puzzleId, "2026-07-12");
    assert.equal(inputs.challenge.toISOString(), "2026-07-12T00:00:00.000Z");
    assert.equal(inputs.monday.toISOString(), "2026-07-06T00:00:00.000Z");
    assert.deepEqual(data.members[0], { nickname: "Ada", played: true, attempts: 2, points: 5, rank: 1, isYou: true });
    await assert.rejects(teamDetails(player, team, now, "2026-07-14"), { status: 400, code: "invalid_puzzle" });
    await assert.rejects(teamDetails(player, team, now, "2026-06-31"), { status: 400, code: "invalid_puzzle" });
  } finally { database.withDatabase = original; }
});
