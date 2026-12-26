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
    const { configuration, enable, extend } = require("../dist/rotation-store.js");
    const { index, idAt } = require("../../calendar.js");
    const previous = Array.from({length:index("2027-01-01")}, (_,i)=>({
      partitionKey:idAt(i).slice(0,7),rowKey:idAt(i),word:"casa"
    }));
    await publish(table, previous);
    // Complete January with synthetic records before enabling the monthly timer.
    await publish(table, Array.from({length:28}, (_,i)=>({
      partitionKey:"2027-01",rowKey:idAt(index("2027-01-04")+i),word:"casa"
    })));
    const words = [4,5,6].flatMap(n => Array.from({length:50},(_,i)=>
      "x".repeat(n-2)+String.fromCharCode(97+Math.floor(i/26),97+i%26)));
    const config = configuration({words,themes:{"02":words.slice(40,65)}}, "2027-01-31");
    await enable(table,config);
    assert.equal(await extend(table,"2026-02-01"),"2027-02-28");
    assert.equal(await extend(table,"2026-02-01"),"2027-02-28");
    assert.equal((await handler("2027-02",Date.parse("2027-03-01T10:00:00Z"))).jsonBody.length,28);
    assert.equal((await handler("rotation-v1",now)).status,400);
    console.log("Azurite import, daily, archive and rotation OK");
  } finally {
    await table.deleteTable();
  }
}
check().catch(error => { console.error(error.message); process.exitCode = 1; });
