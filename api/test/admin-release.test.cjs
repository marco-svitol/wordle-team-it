const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, writeFileSync, readFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { spawnSync } = require("node:child_process");

test("temporary firewall rule is removed when SQL bootstrap fails", () => {
  const dir = mkdtempSync(join(tmpdir(), "wordle-team-it-release-"));
  try {
    writeFileSync(join(dir, "az"), '#!/bin/sh\nprintf "%s\\n" "$*" >> "$CALL_LOG"\n', { mode: 0o755 });
    writeFileSync(join(dir, "sqlcmd"), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    const result = spawnSync("bash", [join(__dirname, "../../sql/admin-release.sh")], {
      env: { ...process.env, PATH: dir + ":" + process.env.PATH, CALL_LOG: join(dir, "calls"), SQL_RESOURCE_GROUP: "group", SQL_SERVER_NAME: "example", SQL_SERVER_FQDN: "example.database.windows.net", SQL_DATABASE_NAME: "db", SQL_IDENTITY_NAME: "function-identity", SQL_MANAGED_IDENTITY_CLIENT_ID: "01234567-0123-0123-0123-0123456789ab", SQL_ADMIN_IP: "203.0.113.8" },
      encoding: "utf8",
    });
    assert.notEqual(result.status, 0);
    const calls = readFileSync(join(dir, "calls"), "utf8");
    assert.match(calls, /firewall-rule create/);
    assert.match(calls, /--start-ip-address 203\.0\.113\.8 --end-ip-address 203\.0\.113\.8/);
    assert.match(calls, /firewall-rule delete/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("migration command only runs pending SQL files", () => {
  const dir = mkdtempSync(join(tmpdir(), "wordle-team-it-migrations-"));
  try {
    writeFileSync(join(dir, "sqlcmd"), '#!/bin/sh\nprintf "%s\\n" "$*" >> "$CALL_LOG"\ncase "$*" in *"SELECT COUNT(*)"*) printf "%s\\n" "$APPLIED";; esac\n', { mode: 0o755 });
    for (const applied of ["1", "0"]) {
      const log = join(dir, "calls-" + applied);
      const result = spawnSync("bash", [join(__dirname, "../../sql/migrate.sh")], {
        env: { ...process.env, PATH: dir + ":" + process.env.PATH, CALL_LOG: log, APPLIED: applied, SQL_SERVER_FQDN: "example.database.windows.net", SQL_DATABASE_NAME: "db" },
        encoding: "utf8",
      });
      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(log, "utf8").includes("-i "), applied === "0");
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("unsafe zero IP representations are rejected before creating a firewall rule", () => {
  for (const address of ["0.0.0.0", "000.0.0.0"]) {
    const result = spawnSync("bash", [join(__dirname, "../../sql/admin-release.sh")], {
      env: { ...process.env, SQL_RESOURCE_GROUP: "group", SQL_SERVER_NAME: "example", SQL_SERVER_FQDN: "example.database.windows.net", SQL_DATABASE_NAME: "db", SQL_IDENTITY_NAME: "function-identity", SQL_MANAGED_IDENTITY_CLIENT_ID: "01234567-0123-0123-0123-0123456789ab", SQL_ADMIN_IP: address },
      encoding: "utf8",
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /IPv4 address|firewall rule/);
  }
});