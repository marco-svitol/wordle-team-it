const { test } = require("node:test");
const assert = require("node:assert/strict");
const { scoreMembers } = require("../dist/teams.js");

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