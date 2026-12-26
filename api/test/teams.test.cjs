const { test } = require("node:test");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const { teamService } = require("../dist/teams");
const { storeResult } = require("../dist/results");
const { fixture } = require("./table-fixture.cjs");
const { directory, inviteKey, teamKey } = require("../dist/table-store");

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

test("ownership passes to a remaining member and the previous owner’s invitations are revoked", async t => {
  const store = await fixture(t);
  const teams = teamService(store);
  const owner = player(1), guest = player(2);
  const { id } = await teams.createTeam(owner, "Amici", "Anna");
  const { token } = await teams.createInvite(owner, id);
  await teams.acceptInvite(guest, token, true, "Bruno");
  await assert.rejects(teams.createInvite(player(3), id), { status: 403, code: "forbidden" });
  const guestInvite = (await teams.createInvite(guest, id)).token;
  assert.equal((await teams.previewInvite(guestInvite)).inviter, "Bruno");

  const legacyToken = "x".repeat(43);
  const oldTeam = await store.get(directory, teamKey(id));
  await store.create({
    partitionKey: directory, rowKey: inviteKey(createHash("sha256").update(legacyToken).digest("hex")), team: id,
    inviteEpoch: oldTeam.inviteEpoch, expiresAt: Date.now() + 86400000,
  });
  assert.equal((await teams.previewInvite(legacyToken)).inviter, "Anna");

  await assert.rejects(teams.teamDetails(player(3), id), { status: 403, code: "forbidden" });
  await teams.leaveTeam(owner, id);
  await teams.leaveTeam(owner, id);
  assert.equal((await teams.listTeams(guest)).teams[0].owner, true);
  await assert.rejects(teams.previewInvite(token), { status: 404, code: "invalid_invite" });
  await assert.rejects(teams.previewInvite(legacyToken), { status: 404, code: "invalid_invite" });
  assert.equal((await teams.previewInvite(guestInvite)).inviter, "Bruno");
  const next = await teams.createInvite(guest, id);
  assert.equal((await teams.previewInvite(next.token)).inviter, "Bruno");
  await teams.leaveTeam(guest, id);
  await assert.rejects(teams.previewInvite(next.token), { status: 404, code: "invalid_invite" });
});

test("a fresh table starts with no team, invites or scores", async t => {
  const teams = teamService(await fixture(t));
  assert.deepEqual(await teams.listTeams(player(1)), { teams: [], teamLimit: 1, nickname: null });
  await assert.rejects(teams.previewInvite("a".repeat(43)), { status: 404, code: "invalid_invite" });
  const { id } = await teams.createTeam(player(1), "Amici", "Anna");
  const standings = await teams.teamDetails(player(1), id);
  assert.deepEqual(standings.members.map(row => [row.nickname, row.points, row.lastResult]), [["Anna", 0, null]]);
});

test("Rome dates, result visibility and independent standings work with newly saved results", async t => {
  const storage = await fixture(t);
  const teams = teamService(storage), now = new Date("2026-07-12T22:30:00Z");
  const anna = player(1), bruno = player(2), carla = player(3);
  const { id } = await teams.createTeam(anna, "Amici", "Anna");
  const invite = await teams.createInvite(anna, id);
  await teams.acceptInvite(bruno, invite.token, true, "Bruno");
  await teams.acceptInvite(carla, invite.token, true, "Carla");
  for (const [player, puzzleId, attempts] of [
    [anna, "2026-07-02", 5], [anna, "2026-07-12", 2], [bruno, "2026-07-03", 1],
    [bruno, "2026-07-11", null], [bruno, "2026-07-12", 2], [bruno, "2026-07-13", 1],
  ]) {
    assert.equal(await storeResult(storage, player, { puzzleId, attempts }, new Date(puzzleId + "T12:00:00Z")), "saved");
  }

  const visible = await teams.teamDetails(anna, id, now, "2026-07-12");
  assert.equal(visible.today, "2026-07-13");
  assert.deepEqual(visible.members.map(m => [m.nickname, m.points, m.rank]), [["Anna", 5, 1], ["Bruno", 5, 1], ["Carla", 0, 3]]);
  assert.deepEqual(visible.allTimeMembers.map(m => [m.nickname, m.points, m.rank]), [["Bruno", 11, 1], ["Anna", 7, 2], ["Carla", 0, 3]]);
  assert.deepEqual(visible.championshipMembers.map(m => m.points), [10, 6, 0]);
  const monday = await teams.teamDetails(carla, id, now);
  assert.deepEqual(monday.championshipMembers.map(m => [m.nickname, m.points]), [["Bruno", 20], ["Anna", 16], ["Carla", 0]]);
  assert.equal(monday.championshipMembers[0].rounds[0].monday, "2026-07-06");
  assert.ok(!("weeks" in monday.members[0]));
  const hidden = await teams.teamDetails(carla, id, now, "2026-07-12");
  assert.equal(hidden.reveal, false);
  assert.equal(hidden.members[0].points, 0);
  assert.deepEqual(hidden.members[1].lastResult, { puzzleId: "2026-07-11", attempts: null, points: 0 });
  assert.equal(hidden.members[0].attempts, null);
  await assert.rejects(teams.teamDetails(anna, id, now, "2026-07-10"), { code: "invalid_puzzle" });
  await assert.rejects(teams.teamDetails(anna, id, now, "2026-06-31"), { code: "invalid_puzzle" });
});

test("only the current owner can remove a member, and a stale removal cannot remove a new membership", async t => {
  const store = await fixture(t);
  const teams = teamService(store);
  const anna = player(1), bruno = player(2), carla = player(3);
  const { id } = await teams.createTeam(anna, "Amici", "Anna");
  const { token } = await teams.createInvite(anna, id);
  await teams.acceptInvite(bruno, token, true, "Bruno");
  await teams.acceptInvite(carla, token, true, "Carla");
  const before = await teams.teamDetails(anna, id);
  const carlaMembership = before.manageableMembers.find(member => member.nickname === "Carla").membershipId;
  assert.deepEqual((await teams.listManageableMembers(anna, id)).members, before.manageableMembers);
  await assert.rejects(teams.listManageableMembers(bruno, id), { status: 403, code: "forbidden" });

  assert.equal((await teams.teamDetails(bruno, id)).manageableMembers, undefined);
  await assert.rejects(teams.removeMember(bruno, id, carlaMembership), { status: 403, code: "forbidden" });
  await assert.rejects(teams.removeMember(player(4), id, carlaMembership), { status: 403, code: "forbidden" });

  await teams.removeMember(anna, id, carlaMembership);
  assert.deepEqual((await teams.listTeams(carla)).teams, []);
  await assert.rejects(teams.teamDetails(carla, id), { status: 403, code: "forbidden" });

  await teams.acceptInvite(carla, token, true);
  await teams.removeMember(anna, id, carlaMembership);
  assert.equal((await teams.listTeams(carla)).teams[0].id, id);

  await teams.leaveTeam(anna, id);
  assert.equal((await teams.listTeams(bruno)).teams[0].owner, true);
  const after = await teams.teamDetails(bruno, id);
  assert.equal(after.manageableMembers.length, 1);
  assert.deepEqual((await teams.listManageableMembers(bruno, id)).members, after.manageableMembers);
  await assert.rejects(teams.listManageableMembers(anna, id), { status: 403, code: "forbidden" });

  const newMembership = after.manageableMembers[0].membershipId;
  assert.notEqual(newMembership, carlaMembership);
  await assert.rejects(teams.removeMember(anna, id, newMembership), { status: 403, code: "forbidden" });
  await teams.removeMember(bruno, id, newMembership);
  assert.deepEqual((await teams.listTeams(carla)).teams, []);
  assert.deepEqual((await teams.teamDetails(bruno, id)).members.map(member => member.nickname), ["Bruno"]);
});


test("a member's invitation can be accepted and is revoked when that membership ends", async t => {
  const teams = teamService(await fixture(t));
  const owner = player(1), member = player(2), guest = player(3), outsider = player(4);
  const { id } = await teams.createTeam(owner, "Amici", "Anna");
  const { token } = await teams.createInvite(owner, id);
  await teams.acceptInvite(member, token, true, "Bruno");
  const memberInvite = (await teams.createInvite(member, id)).token;
  assert.deepEqual(await teams.previewInvite(memberInvite), { id, name: "Amici", inviter: "Bruno" });
  assert.deepEqual(await teams.acceptInvite(guest, memberInvite, true, "Carla"), { id });

  const roster = await teams.listManageableMembers(owner, id);
  const memberId = roster.members.find(entry => entry.nickname === "Bruno").membershipId;
  await assert.rejects(teams.removeMember(member, id, memberId), { status: 403, code: "forbidden" });
  await teams.removeMember(owner, id, memberId);
  await assert.rejects(teams.previewInvite(memberInvite), { status: 404, code: "invalid_invite" });
  await assert.rejects(teams.acceptInvite(outsider, memberInvite, true, "Dario"), { status: 404, code: "invalid_invite" });

  await teams.acceptInvite(member, token, true);
  await assert.rejects(teams.previewInvite(memberInvite), { status: 404, code: "invalid_invite" });
  const next = (await teams.createInvite(member, id)).token;
  assert.equal((await teams.previewInvite(next)).inviter, "Bruno");
  await teams.leaveTeam(member, id);
  await assert.rejects(teams.previewInvite(next), { status: 404, code: "invalid_invite" });
});

test("championship rewards participation, skips absences and shares tied places", () => {
  const { championship } = require("../dist/championship.js");
  const players = [8,8,2,1,0,null].map(score => ({ weeks: new Map(score === null ? [] : [[0,score]]) }));
  const awards = championship(players);
  assert.deepEqual(awards.map(a => a.points), [10,10,4,1,1,0]);
  assert.deepEqual(awards[5].rounds, []);
});
