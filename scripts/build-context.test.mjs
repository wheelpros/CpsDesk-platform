import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";

// Exercise Docker's actual pattern matching with synthetic files only.
test("the shared Docker context excludes local credentials, sessions and backups", (t) => {
  const root = mkdtempSync(join(tmpdir(), "cpsdesk-context-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const input = join(root, "input");
  const output = join(root, "output");
  const keep = [
    ".env.example",
    "packages/db/drizzle/migration.sql",
    "apps/api/src/main.ts",
    "apps/connect/sql/001_registry.sql",
    "apps/connect/src/main.ts",
    "apps/login/src/main.ts",
  ];
  const omit = [
    ".env",
    ".env.production",
    "apps/web/.env.local",
    "apps/api/.env",
    "apps/connect/.env",
    "apps/connect/.env.production",
    "apps/login/.env",
    ".npmrc",
    "apps/web/e2e/.auth/account.json",
    "local/key.pem",
    "api.key",
    "backup.dump",
    "archives/db.sql.gz",
    "local/dev.p12",
    "local/dev.pfx",
    "server.log",
  ];
  for (const name of [...keep, ...omit]) {
    const file = join(input, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, "fixture");
  }
  copyFileSync(new URL("../.dockerignore", import.meta.url), join(input, ".dockerignore"));
  execFileSync(
    "docker",
    ["build", "--network=none", "--output", "type=local,dest=" + output, "-f", "-", input],
    {
      input: "FROM scratch\nCOPY . /\n",
      stdio: "pipe",
    },
  );
  const copied = readdirSync(output, { recursive: true }).map((name) => name.replaceAll("\\", "/"));
  for (const name of keep) assert.ok(copied.includes(name), "Missing " + name);
  for (const name of omit) assert.ok(!copied.includes(name), "Unexpected " + name);
});
