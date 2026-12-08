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
    const player = { id: Buffer.alloc(32, 1) };
    const team = "01234567-0123-0123-0123-0123456789ab";
    await assert.rejects(createInvite(player, team), error => error instanceof TeamError && error.status === 403);
    await assert.rejects(teamDetails(player, team), error => error instanceof TeamError && error.status === 403);
    assert.match(statements[0], /IF @owner=@player AND EXISTS/);
    assert.match(statements[1], /viewer\.player_id=@player/);
  } finally { database.withDatabase = original; }
});
