// Private operator tool, deliberately excluded from the Function and Pages.
const fs = require("node:fs");
const path = require("node:path");
const calendar = require("../../calendar.js");

function validate(rows, cutoff) {
  const start = calendar.index(cutoff);
  if (!Number.isInteger(start) || start < 1 || calendar.idAt(start) !== cutoff ||
      !Array.isArray(rows) || rows.length <= start) throw Error("Invalid cutoff or empty schedule");
  const guesses = new Set([4, 5, 6].flatMap(n =>
    fs.readFileSync(path.join(__dirname, "../../guesses", n + ".txt"), "utf8").trim().split(/\s+/)));
  const used = new Set();
  return rows.map(({ puzzleId, word }, index) => {
    if (puzzleId !== calendar.idAt(index) || typeof word !== "string" ||
        !/^[a-z]{4,6}$/.test(word) || (index >= start && (!guesses.has(word) || used.has(word)))) {
      throw Error("Invalid date, word or repeat at row " + (index + 1));
    }
    if (index >= start - 365) used.add(word);
    return { partitionKey: puzzleId.slice(0, 7), rowKey: puzzleId, word };
  });
}

async function publish(table, rows) {
  // A retry skips identical rows. Never overwrite an existing puzzle.
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.partitionKey)) groups.set(row.partitionKey, []);
    groups.get(row.partitionKey).push(row);
  }
  for (const [month, entries] of groups) {
    const existing = new Map();
    for await (const row of table.listEntities({ queryOptions: { filter: "PartitionKey eq '" + month + "'" } }))
      existing.set(row.rowKey, row.word);
    const actions = [];
    for (const row of entries) {
      if (!existing.has(row.rowKey)) actions.push(["create", row]);
      else if (existing.get(row.rowKey) !== row.word) throw Error("Conflict in " + month);
    }
    if (actions.length) await table.submitTransaction(actions);
  }
}

async function main() {
  const [file, cutoff, mode] = process.argv.slice(2);
  const rows = validate(JSON.parse(fs.readFileSync(file, "utf8")), cutoff);
  console.log("Validated", rows.length, "rows through", rows.at(-1).rowKey);
  if (!mode) return;
  const endpoint = process.env.WORDLE_TABLE_ENDPOINT;
  if (mode !== "--publish" || !/^https:\/\/[a-z0-9]+\.table\.core\.windows\.net\/?$/.test(endpoint))
    throw Error("Expected --publish and an Azure Table endpoint");
  const { TableClient } = require("@azure/data-tables");
  const { AzureCliCredential } = require("@azure/identity");
  await publish(new TableClient(endpoint, "WordleDailySolutionsV1", new AzureCliCredential()), rows);
  console.log("Calendar imported");
}
if (require.main === module) main().catch(error => {
  console.error(error.statusCode || "Check input, credentials and existing dates. No overwrites allowed.");
  process.exitCode = 1;
});
module.exports = { validate, publish };
