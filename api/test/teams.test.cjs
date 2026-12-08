const { test } = require("node:test");
const assert = require("node:assert/strict");
const database = require("../dist/database.js");
const { acceptInvite, createTeam, leaveTeam, listTeams, previewInvite, teamDetails, TeamError } = require("../dist/teams.js");

test("a player can create or join one team and retry an existing membership", async () => {
  const player = { id: Buffer.alloc(32, 1) };
  const team = "01234567-0123-0123-0123-0123456789ad";
  const invitation = "a".repeat(43);
  const atLimit = error => error instanceof TeamError && error.status === 409 && error.code === "team_limit_reached";
  const results = [
    { outcome: "created", name: "First team" },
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
          if (statement.includes("ORDER BY t.name")) return { recordsets: [[{ id: team }], [{ nickname: "Ada" }]] };
          statements.push(statement);
          assert.deepEqual(inputs.player, player.id);
          return { recordset: [results.shift()] };
        },
      };
    },
  });
  try {
    assert.deepEqual(await listTeams(player), { teams: [{ id: team }], teamLimit: 1, nickname: "Ada" });
    assert.equal((await createTeam(player, "First team")).name, "First team");
    await assert.rejects(createTeam(player, "Second team"), atLimit);
    await assert.rejects(acceptInvite(player, invitation), { status: 400, code: "invite_confirmation_required" });
    await assert.rejects(acceptInvite(player, invitation, true), atLimit);
    assert.deepEqual(await acceptInvite(player, invitation, true), { id: team });
    await assert.rejects(acceptInvite(player, invitation, true), { status: 404, code: "invalid_invite" });
    await assert.rejects(createTeam(player, "New player"), { status: 409, code: "profile_required" });
    await assert.rejects(acceptInvite(player, invitation, true), { status: 409, code: "profile_required" });
    for (const statement of statements) {
      const transaction = statement.indexOf("BEGIN TRANSACTION");
      const playerLock = statement.indexOf("dbo.Profiles WITH (UPDLOCK, HOLDLOCK)");
      const membershipCheck = statement.indexOf("EXISTS (SELECT 1 FROM dbo.Members WHERE player_id=@player)");
      const insert = statement.indexOf("INSERT dbo.Members");
      const commit = statement.indexOf("COMMIT TRANSACTION");
      assert.ok(transaction >= 0 && transaction < playerLock && playerLock < membershipCheck && membershipCheck < insert && insert < commit);
    }
    const alreadyMember = statements[2].indexOf("NOT EXISTS (SELECT 1 FROM dbo.Members");
    assert.ok(alreadyMember >= 0 && alreadyMember < statements[2].indexOf("IF NOT EXISTS (SELECT 1 FROM dbo.Members WHERE player_id=@player)"));
    assert.equal(results.length, 0);
  } finally { database.withDatabase = original; }
});

test("leaving removes only the caller's membership and transfers an owner's team", async () => {
  const player = { id: Buffer.alloc(32, 1) };
  const team = "01234567-0123-0123-0123-0123456789ab";
  const original = database.withDatabase;
  const values = {};
  database.withDatabase = async operation => operation({
    request: () => ({
      input(name, _type, value) { values[name] = value; return this; },
      async query(statement) {
        assert.match(statement, /DELETE FROM dbo\.Members WHERE team_id=@team AND player_id=@player/);
        assert.match(statement, /IF @@ROWCOUNT = 1 AND @owner=@player BEGIN/);
        assert.match(statement, /DELETE FROM dbo\.Invites WHERE team_id=@team/);
        assert.match(statement, /SELECT TOP \(1\) @successor=player_id .* ORDER BY joined_at, player_id/);
        assert.match(statement, /IF @successor IS NOT NULL UPDATE dbo\.Teams SET owner_id=@successor WHERE id=@team/);
        assert.doesNotMatch(statement, /DELETE FROM dbo\.Results/);
      },
    }),
  });
  try {
    assert.deepEqual(await leaveTeam(player, team), { id: team });
    assert.deepEqual(values, { player: player.id, team });
  } finally { database.withDatabase = original; }
});

test("valid invitations can be previewed without inserting any membership", async () => {
  const original = database.withDatabase;
  const records = [[{ id: "team", name: "Amici", inviter: "Bruno" }], []];
  database.withDatabase = async operation => operation({
    request: () => ({
      input() { return this; },
      async query(statement) {
        assert.match(statement, /i\.expires_at > SYSUTCDATETIME\(\)/);
        assert.doesNotMatch(statement, /\b(?:INSERT|UPDATE|DELETE)\b/i);
        return { recordset: records.shift() };
      },
    }),
  });
  try {
    assert.deepEqual(await previewInvite("a".repeat(43)), { id: "team", name: "Amici", inviter: "Bruno" });
    await assert.rejects(previewInvite("a".repeat(43)), { status: 404, code: "invalid_invite" });
  } finally { database.withDatabase = original; }
});

test("weekly and all-time standings rank independently and format visible results", async () => {
  const player = { id: Buffer.alloc(32, 1) };
  const team = "01234567-0123-0123-0123-0123456789ab";
  const rows = [
    { player_id: player.id, nickname: "Anna", played: true, attempts: 1, last_puzzle_id: "2026-07-06", last_attempts: 2, weekly_points: 5, all_time_points: 7 },
    { player_id: Buffer.alloc(32, 2), nickname: "Bruno", played: true, attempts: null, last_puzzle_id: "2026-07-05", last_attempts: null, weekly_points: 5, all_time_points: 12 },
    { player_id: Buffer.alloc(32, 3), nickname: "Carla", played: false, attempts: null, last_puzzle_id: null, last_attempts: null, weekly_points: 0, all_time_points: 0 },
  ];
  const original = database.withDatabase;
  database.withDatabase = async operation => operation({
    request: () => ({
      input() { return this; },
      async query(statement) {
        assert.match(statement, /@reveal=1 OR r\.puzzle_id < @challenge/);
        assert.match(statement, /r\.created_at > m\.joined_at/);
        return { recordsets: [[{ id: team }], [{ reveal: false }], rows] };
      },
    }),
  });
  try {
    const data = await teamDetails(player, team, new Date("2026-07-07T10:00:00Z"));
    assert.deepEqual(data.members.map(member => [member.nickname, member.points, member.rank, member.played, member.attempts]), [
      ["Anna", 5, 1, true, null], ["Bruno", 5, 1, true, null], ["Carla", 0, 3, false, null],
    ]);
    assert.deepEqual(data.members.map(member => member.lastResult), [
      { puzzleId: "2026-07-06", attempts: 2, points: 5 },
      { puzzleId: "2026-07-05", attempts: null, points: 0 },
      null,
    ]);
    assert.deepEqual(data.allTimeMembers.map(member => [member.nickname, member.points, member.rank]), [
      ["Bruno", 12, 1], ["Anna", 7, 2], ["Carla", 0, 3],
    ]);
  } finally { database.withDatabase = original; }
});

test("the results popup can retrieve Sunday's challenge after midnight without using Monday's leaderboard", async () => {
  const player = { id: Buffer.alloc(32, 1) };
  const team = "01234567-0123-0123-0123-0123456789ab";
  const now = new Date("2026-07-12T22:30:00Z");
  const inputs = {};
  const original = database.withDatabase;
  database.withDatabase = async operation => operation({
    request: () => ({
      input(name, _type, value) { inputs[name] = value; return this; },
      async query(statement) {
        assert.match(statement, /r\.puzzle_id >= @monday/);
        assert.match(statement, /puzzle_id=@challenge/);
        return { recordsets: [
          [{ id: team, name: "Amici" }],
          [{ reveal: true }],
          [{ player_id: player.id, nickname: "Ada", played: true, attempts: 2, last_puzzle_id: "2026-07-12", last_attempts: 2, weekly_points: 5, all_time_points: 12 }],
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
    assert.deepEqual(data.members[0], { nickname: "Ada", played: true, attempts: 2, points: 5, rank: 1, isYou: true, lastResult: { puzzleId: "2026-07-12", attempts: 2, points: 5 } });
    await assert.rejects(teamDetails(player, team, now, "2026-07-14"), { status: 400, code: "invalid_puzzle" });
    await assert.rejects(teamDetails(player, team, now, "2026-06-31"), { status: 400, code: "invalid_puzzle" });
  } finally { database.withDatabase = original; }
});
