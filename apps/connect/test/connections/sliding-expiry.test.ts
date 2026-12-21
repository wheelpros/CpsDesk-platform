import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Connections } from "../../src/connections/connection.repository.js";
import { Registry, type Company } from "../../src/companies/registry.repository.js";
import { database, script } from "../../src/testing/database.js";
import { Vault } from "../../src/connections/vault.js";

let db: Awaited<ReturnType<typeof database>>;
let company: Company;
let connections: Connections;
beforeAll(async () => {
  db = await database();
  const registry = new Registry(db.owner);
  await registry.manage(["add", "one", "one.example", "One"]);
  company = (await registry.lookup("one.example"))!;
  connections = new Connections(
    db.pool,
    new Vault(randomBytes(32).toString("base64")),
    async (_host, _app, prior) => ({ ...prior, expires: Date.now() + 900_000 }),
  );
});
afterAll(() => db?.close());

// Signs in, then moves the connection's dates to the given distances from now.
async function connection(age: string, left: string) {
  await db.owner.query("DELETE FROM connect.connections");
  const pair = await connections.create(company, "claude", {
    access: "access",
    refresh: "refresh",
    scope: "whoami",
    expires: Date.now() - 1,
  });
  await db.owner.query(
    "UPDATE connect.connections SET created_at=now()-$1::interval,expires_at=now()+$2::interval",
    [age, left],
  );
  return pair!;
}
async function hours() {
  const { rows } = await db.owner.query(
    `SELECT extract(epoch FROM expires_at-now())::float/3600 AS remaining,
 extract(epoch FROM expires_at-created_at)::float/3600 AS lifetime FROM connect.connections`,
  );
  return rows[0] as { remaining: number; lifetime: number };
}

it("extends an active connection by 14 days on each refresh", async () => {
  const pair = await connection("13 days", "1 day");
  const next = await connections.refresh(pair.refresh_token, "claude");
  expect((await hours()).remaining).toBeCloseTo(14 * 24, 1);
  await db.owner.query("UPDATE connect.connections SET expires_at=now()+interval '2 days'");
  expect(await connections.refresh(next!.refresh_token, "claude")).toBeDefined();
  expect((await hours()).remaining).toBeCloseTo(14 * 24, 1);
});

it("does not extend a connection when only the portal credential is renewed", async () => {
  const pair = await connection("13 days", "1 day");
  expect(await connections.resolve(pair.access_token)).toBeDefined();
  expect((await hours()).remaining).toBeCloseTo(24, 1);
});

it("stops extending 90 days after sign-in", async () => {
  const pair = await connection("89 days 23 hours 55 minutes", "1 minute");
  const last = await connections.refresh(pair.refresh_token, "claude");
  expect((await hours()).lifetime).toBeCloseTo(90 * 24, 3);
  expect(last!.expires_in).toBeGreaterThan(60);
  expect(last!.expires_in).toBeLessThanOrEqual(300);
  await db.owner.query(
    "UPDATE connect.connections SET created_at=now()-interval '90 days',expires_at=now()",
  );
  expect(await connections.refresh(last!.refresh_token, "claude")).toBeUndefined();
});

it("keeps the sign-in time out of the runtime role's reach", async () => {
  await connection("1 day", "13 days");
  await expect(db.pool.query("UPDATE connect.connections SET created_at=now()")).rejects.toThrow(
    "permission denied",
  );
});

it("backfills existing connections for an owner bound by row security", async () => {
  const old = await database(["001_registry", "002_connections"]);
  const tx = await old.owner.connect();
  try {
    const id = randomUUID();
    await tx.query(
      "INSERT INTO connect.agencies(id,slug,host,name) VALUES($1,'a','a.example','A')",
      [id],
    );
    await tx.query(
      `INSERT INTO connect.connections(agency_id,revision,app,credentials,access_until,expires_at)
 VALUES($1,1,'claude','sealed',now(),now()+interval '4 days')`,
      [id],
    );
    await tx.query(`CREATE ROLE connect_owner;
 ALTER SCHEMA connect OWNER TO connect_owner;
 ALTER TABLE connect.agencies OWNER TO connect_owner;
 ALTER TABLE connect.connections OWNER TO connect_owner;
 SET ROLE connect_owner`);
    await tx.query(await script("003_sliding_expiry"));
    expect((await tx.query("SELECT * FROM connect.connections")).rows).toEqual([]);
    await tx.query("RESET ROLE");
    const { rows } = await tx.query(
      "SELECT expires_at-created_at=interval '14 days' AS backfilled FROM connect.connections",
    );
    expect(rows).toEqual([{ backfilled: true }]);
    await new Registry(old.pool).ready();
  } finally {
    tx.release();
    await old.close();
  }
});
