const { randomUUID } = require("node:crypto");
const { AzureTableStore } = require("../dist/table-store");

function failure(statusCode) { return Object.assign(new Error("Storage conflict"), { statusCode }); }

class MemoryTable {
  rows = new Map();
  key(row) { return JSON.stringify([row.partitionKey, row.rowKey]); }
  async get(partitionKey, rowKey) { return this.rows.get(this.key({ partitionKey, rowKey })); }
  async *list(partition, from = "", until = "\uffff") {
    const rows = [...this.rows.values()].filter(row => row.partitionKey === partition && row.rowKey >= from && row.rowKey < until);
    yield* rows.sort((a, b) => a.rowKey < b.rowKey ? -1 : 1);
  }
  async create(row) { await this.commit([["create", row]]); }
  async commit(changes) {
    const copy = new Map(this.rows);
    for (const [action, row, , options] of changes) {
      const key = this.key(row), actual = copy.get(key);
      if (action === "create" && actual) throw failure(409);
      if (action === "update" && actual?.etag !== options.etag) throw failure(412);
      if (action === "delete") copy.delete(key);
      else copy.set(key, { ...actual, ...row, etag: randomUUID() });
    }
    this.rows = copy;
  }
}

async function fixture(testContext) {
  const connection = process.env.TEST_TABLE_CONNECTION_STRING;
  if (!connection) return new MemoryTable();
  const { TableClient } = require("@azure/data-tables");
  const client = TableClient.fromConnectionString(connection, "Test" + randomUUID().replace(/-/g, ""));
  await client.createTable();
  testContext.after(() => client.deleteTable());
  return new AzureTableStore(client);
}

module.exports = { fixture, MemoryTable };
