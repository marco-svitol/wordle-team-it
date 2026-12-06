const assert = require("node:assert/strict");
const calendar = require("../calendar.js");

assert.equal(calendar.puzzleId("2024-06-01T22:00:00Z"), "2024-06-02");
assert.equal(calendar.puzzleId("2024-06-01T21:59:59Z"), "2024-06-01");
assert.equal(calendar.puzzleId("2024-12-01T23:00:00Z"), "2024-12-02");
assert.equal(calendar.puzzleId("2024-12-01T22:59:59Z"), "2024-12-01");
assert.equal(calendar.index("2022-01-03"), 0);
assert.equal(calendar.index("2024-04-01") - calendar.index("2024-03-31"), 1);
assert.equal(calendar.index("2024-10-28") - calendar.index("2024-10-27"), 1);
assert.equal(calendar.nextMidnight("2024-03-30T23:00:00Z") - Date.parse("2024-03-30T23:00:00Z"), 23 * 3600000);
assert.equal(calendar.nextMidnight("2024-10-26T22:00:00Z") - Date.parse("2024-10-26T22:00:00Z"), 25 * 3600000);
assert.equal(new Date(calendar.nextMidnight("2024-06-01T21:59:59Z")).toISOString(), "2024-06-01T22:00:00.000Z");
assert.equal(new Date(calendar.nextMidnight("2024-12-01T22:59:59Z")).toISOString(), "2024-12-01T23:00:00.000Z");
console.log("Rome calendar tests passed");