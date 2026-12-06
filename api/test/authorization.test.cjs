const { test } = require("node:test");
const assert = require("node:assert/strict");
const database = require("../dist/database.js");
const { createInvite, teamDetails, TeamError } = require("../dist/teams.js");

test("non-owners cannot invite and non-members cannot read a team", async () => {
  const original = database.withDatabase;
  const statements = [];
  database.withDatabase = async operation => operation({ request: () => ({
    input() { return this; },
    async query(statement) {
      statements.push(statement);
      return statement.includes("INSERT dbo.Invites") ? { recordset: [{ inserted: 0 }] } : { recordsets: [[], [], []] };
    },
  }) });
  try {
    const player = { tenantId: "01234567-0123-0123-0123-0123456789ab", objectId: "01234567-0123-0123-0123-0123456789ab" };
    const team = "01234567-0123-0123-0123-0123456789ab";
    await assert.rejects(createInvite(player, team), error => error instanceof TeamError && error.status === 403);
    await assert.rejects(teamDetails(player, team), error => error instanceof TeamError && error.status === 403);
    assert.match(statements[0], /owner_tenant_id=@tenant AND owner_object_id=@object/);
    assert.match(statements[1], /viewer\.tenant_id=@tenant AND viewer\.object_id=@object/);
  } finally { database.withDatabase = original; }
});