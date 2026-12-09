const { test } = require("node:test");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const { teamService } = require("../dist/teams");
const { directory, resultPartition } = require("../dist/table-store");
const { fixture } = require("./table-fixture.cjs");
const { buildRows, importRows } = require("../scripts/import-table.cjs");

const player = id => ({ id: Buffer.alloc(32, id) });
const teamId = "01234567-0123-0123-0123-0123456789ab";

test("simultaneous invites cannot create two memberships and acceptance can be retried", async t => {
  const teams = teamService(await fixture(t));
  const owner = player(1), other = player(2), guest = player(3);
  const a = await teams.createTeam(owner, "Amici", "Anna", teamId);
  assert.deepEqual(await teams.createTeam(owner, "Amici", undefined, teamId), a);
  const b = await teams.createTeam(other, "Famiglia", "Bruno");
  await assert.rejects(teams.createTeam(owner, "Altra"), { status: 409, code: "team_limit_reached" });
  const aInvite = (await teams.createInvite(owner, a.id)).token;
  const bInvite = (await teams.createInvite(other, b.id)).token;
  assert.deepEqual(await teams.previewInvite(aInvite), { id: a.id, name: "Amici", inviter: "Anna" });
  await assert.rejects(teams.acceptInvite(guest, aInvite, false), { status: 400, code: "invite_confirmation_required" });
  await assert.rejects(teams.acceptInvite(guest, aInvite, true), { status: 409, code: "profile_required" });

  // With an existing profile, the two batches need the profile ETag to keep just one membership.
  const former = await teams.createTeam(guest, "Squadra precedente", "Carla");
  await teams.leaveTeam(guest, former.id);
  const joined = await Promise.allSettled([
    teams.acceptInvite(guest, aInvite, true, "Carla"), teams.acceptInvite(guest, bInvite, true, "Carla"),
  ]);
  assert.equal(joined.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(joined.find(result => result.status === "rejected").reason.code, "team_limit_reached");
  const winning = joined.find(result => result.status === "fulfilled").value.id;
  assert.deepEqual((await teams.listTeams(guest)).teams.map(team => team.id), [winning]);
  assert.deepEqual(await teams.acceptInvite(guest, winning === a.id ? aInvite : bInvite, true), { id: winning });
  const now = new Date();
  const totalMemberships = (await teams.teamDetails(owner, a.id, now)).members.length
    + (await teams.teamDetails(other, b.id, now)).members.length;
  assert.equal(totalMemberships, 3);

  await teams.leaveTeam(guest, winning);
  await teams.acceptInvite(guest, winning === a.id ? bInvite : aInvite, true);
  assert.equal((await teams.listTeams(guest)).teams[0].nickname, "Carla");
});

test("ownership passes to a remaining member and old invitations are revoked", async t => {
  const teams = teamService(await fixture(t));
  const owner = player(1), guest = player(2);
  const { id } = await teams.createTeam(owner, "Amici", "Anna");
  const { token } = await teams.createInvite(owner, id);
  await teams.acceptInvite(guest, token, true, "Bruno");
  await assert.rejects(teams.createInvite(guest, id), { status: 403, code: "forbidden" });
  await assert.rejects(teams.teamDetails(player(3), id), { status: 403, code: "forbidden" });
  await teams.leaveTeam(owner, id);
  await teams.leaveTeam(owner, id);
  assert.equal((await teams.listTeams(guest)).teams[0].owner, true);
  await assert.rejects(teams.previewInvite(token), { status: 404, code: "invalid_invite" });
  const next = await teams.createInvite(guest, id);
  assert.equal((await teams.previewInvite(next.token)).inviter, "Bruno");
  await teams.leaveTeam(guest, id);
  await assert.rejects(teams.previewInvite(next.token), { status: 404, code: "invalid_invite" });
});

function legacy() {
  const anna = player(1).id, bruno = player(2).id, carla = player(3).id;
  return [
    [{ player_id: anna, nickname: "Anna" }, { player_id: bruno, nickname: "Bruno" }, { player_id: carla, nickname: "Carla" }],
    [{ id: teamId, name: "Amici", owner_id: anna }],
    [anna, bruno, carla].map(player_id => ({ player_id, team_id: teamId, joined_at: "2026-07-01T10:00:00.0000001" })),
    [{ token_hash: createHash("sha256").update("a".repeat(43)).digest(), expires_at: new Date(Date.now() + 86400000), team_id: teamId }],
    [
      { player_id: anna, puzzle_id: "2026-07-01", attempts: 1, created_at: "2026-07-01T10:00:00" },
      { player_id: anna, puzzle_id: "2026-07-02", attempts: 5, created_at: "2026-07-02T10:00:00" },
      { player_id: anna, puzzle_id: "2026-07-12", attempts: 2, created_at: "2026-07-12T10:00:00" },
      { player_id: bruno, puzzle_id: "2026-07-03", attempts: 1, created_at: "2026-07-03T10:00:00" },
      { player_id: bruno, puzzle_id: "2026-07-11", attempts: null, created_at: "2026-07-11T10:00:00" },
      { player_id: bruno, puzzle_id: "2026-07-12", attempts: 2, created_at: "2026-07-12T10:00:00" },
      { player_id: bruno, puzzle_id: "2026-07-13", attempts: 1, created_at: "2026-07-13T10:00:00" },
    ],
  ];
}

test("imported history preserves membership, Rome dates, visibility and independent standings", async t => {
  const storage = await fixture(t);
  for (const row of buildRows(legacy())) await storage.create(row);
  const teams = teamService(storage), now = new Date("2026-07-12T22:30:00Z");
  const visible = await teams.teamDetails(player(1), teamId, now, "2026-07-12");
  assert.equal(visible.today, "2026-07-13");
  assert.deepEqual(visible.members.map(m => [m.nickname, m.points, m.rank]), [["Anna", 5, 1], ["Bruno", 5, 1], ["Carla", 0, 3]]);
  assert.deepEqual(visible.allTimeMembers.map(m => [m.nickname, m.points, m.rank]), [["Bruno", 11, 1], ["Anna", 7, 2], ["Carla", 0, 3]]);
  const hidden = await teams.teamDetails(player(3), teamId, now, "2026-07-12");
  assert.equal(hidden.reveal, false);
  assert.equal(hidden.members[0].points, 0);
  assert.deepEqual(hidden.members[1].lastResult, { puzzleId: "2026-07-11", attempts: null, points: 0 });
  assert.equal(hidden.members[0].attempts, null);
  await assert.rejects(teams.teamDetails(player(1), teamId, now, "2026-07-10"), { code: "invalid_puzzle" });
  await assert.rejects(teams.teamDetails(player(1), teamId, now, "2026-06-31"), { code: "invalid_puzzle" });
  const duplicate = legacy();
  duplicate[2].push(duplicate[2][0]);
  assert.throws(() => buildRows(duplicate), /multiple memberships/);
});

test("import completes a partial copy and activates only a verified table", async t => {
  const azure = await fixture(t);
  if (!azure.client) return t.skip("Requires Azurite or a Table Storage account");
  const rows = buildRows(legacy());
  await azure.create(rows[0]);
  await importRows(azure.client, rows);
  assert.equal((await azure.get(directory, "schema-v1")).schemaVersion, 1);
  assert.deepEqual(await teamService(azure).previewInvite("a".repeat(43)), { id: teamId, name: "Amici", inviter: "Anna" });
  assert.equal((await azure.get(resultPartition(player(1).id.toString("hex")), "2026-07-12")).attempts, 2);
  await assert.rejects(importRows(azure.client, []), /already activated/);
});
