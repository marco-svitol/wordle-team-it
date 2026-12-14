// Integration check against an isolated local emulator only.
const { TableClient } = require("@azure/data-tables");
const { randomUUID } = require("node:crypto");
const assert = require("node:assert/strict");
const { publish } = require("./calendar.cjs");
const { dailyHandler } = require("../dist/daily.js");

async function check() {
  const name = "Check" + randomUUID().replaceAll("-", "");
  process.env.WORDLE_DAILY_TABLE_NAME = name;
  process.env.WORDLE_TABLE_CONNECTION_STRING = "UseDevelopmentStorage=true";
  const table = TableClient.fromConnectionString("UseDevelopmentStorage=true", name);
  await table.createTable();
  try {
    const rows = ["mare", "prato", "limone"].map((word, i) => ({
      partitionKey: "2027-01", rowKey: "2027-01-0" + (i + 1), word,
    }));
    await publish(table, rows);
    await publish(table, rows);
    const handler = dailyHandler();
    const now = Date.parse("2027-01-01T23:00:00Z");
    assert.equal((await handler(undefined, now)).jsonBody.word, "prato");
    assert.deepEqual((await handler("2027-01", now)).jsonBody, [{ puzzleId: "2027-01-01", word: "mare" }]);
    assert.equal((await handler(undefined, now + 2 * 86400000)).status, 503);
    console.log("Azurite import, daily and archive OK");
  } finally {
    await table.deleteTable();
  }
}
check().catch(error => { console.error(error.message); process.exitCode = 1; });
