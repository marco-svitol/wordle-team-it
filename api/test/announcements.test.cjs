const { test } = require("node:test");
const assert = require("node:assert/strict");
const { teamService } = require("../dist/teams");
const { fixture } = require("./table-fixture.cjs");

const player = id => ({ id: Buffer.alloc(32, id) });
const owner = player(1), guest = player(2), other = player(3);
const draft = { action: "create", title: "Auguri!", message: "Per te", button: "Un abbraccio!",
  image: "nonna-papera", reaction: true, start: null, end: "2026-03-29" };

async function setup(t) {
  let now = Date.parse("2026-03-28T22:59Z");
  const service = teamService(await fixture(t), () => now);
  const { id } = await service.createTeam(owner, "Lasagne", "Anna");
  await service.createTeam(other, "Tomini", "Carlo");
  const join = async () => service.acceptInvite(guest, (await service.createInvite(owner, id)).token, true, "Bruna");
  await join();
  return { service, id, join, at: time => { now = Date.parse(time); },
    list: async who => (await service.listTeams(who)).teams[0].announcements,
    send: (who, data) => service.announcement(who, id, data) };
}

test("team boundaries, owner actions, removal and ownership transfer", async t => {
  const { send, list, service, id, join } = await setup(t);
  await send(owner, draft);
  const [notice] = await list(guest);
  assert.deepEqual(await list(other), []);
  for (const action of ["create", "edit", "delete"]) {
    await assert.rejects(send(guest, { ...notice, action }), { status: 403 });
  }
  await assert.rejects(send(other, { action: "react", id: notice.id }), { status: 403 });
  await service.leaveTeam(guest, id);
  await assert.rejects(send(guest, { action: "seen", id: notice.id }), { status: 403 });
  await join();
  await service.leaveTeam(owner, id);
  await assert.rejects(send(owner, draft), { status: 403 });
  await send(guest, { ...notice, action: "delete" });
  assert.deepEqual(await list(guest), []);
});

test("inclusive Europe/Rome dates across daylight saving and validated content", async t => {
  const { send, list, at } = await setup(t);
  for (const invalid of [{ image: "../bad" }, { message: " " }, { title: "x".repeat(61) },
    { end: "2026-02-30" }, { start: "2026-03-30" }, { reaction: "true" }]) {
    await assert.rejects(send(owner, { ...draft, ...invalid }), { status: 400 });
  }
  await send(owner, { ...draft, start: draft.end });
  const [notice] = await list(owner);
  assert.equal(notice.status, "scheduled");
  assert.deepEqual(await list(guest), []);
  await assert.rejects(send(guest, { action: "seen", id: notice.id }), { status: 404 });
  at("2026-03-28T23:00Z");
  assert.equal((await list(guest))[0].status, "active");
  at("2026-03-29T22:00Z");
  assert.deepEqual(await list(guest), []);
  assert.equal((await list(owner))[0].status, "expired");
  await assert.rejects(send(guest, { action: "react", id: notice.id }), { status: 404 });
});

test("receipts survive rejoining, retries count once and edits preserve reactions", async t => {
  const { send, list, service, id, join } = await setup(t);
  await send(owner, draft);
  const [notice] = await list(guest);
  const react = { action: "react", id: notice.id };
  await send(guest, { ...react, action: "seen" });
  assert.equal((await list(guest))[0].seen, true);
  assert.equal((await list(owner))[0].seen, false);
  await Promise.all([send(guest, react), send(guest, react), send(owner, react)]);
  await service.leaveTeam(guest, id);
  await join();
  await send(guest, react);
  await send(owner, { ...notice, action: "edit", title: "Ciao!", reaction: false, count: 99 });
  const [edited] = await list(guest);
  assert.equal(edited.count, 2);
  assert.equal(edited.reacted, true);
  assert.equal(edited.title, "Ciao!");
  await assert.rejects(send(owner, { ...notice, action: "delete" }), { status: 409 });
  await assert.rejects(send(guest, react), { status: 400 });
});
