import { randomBytes } from "node:crypto";
import { expect, it, vi } from "vitest";
import { RedisContainer } from "@testcontainers/redis";
import { Redis } from "ioredis";
import { z } from "zod";
import { database } from "../../src/testing/database.js";
import { Registry } from "../../src/companies/registry.repository.js";
import { Connections, type Credentials } from "../../src/connections/connection.repository.js";
import { Vault, Tickets } from "../../src/connections/vault.js";

const vault = new Vault(randomBytes(32).toString("base64"));
it("stores one-use encrypted state bound to the Redis key", async () => {
  const server = await new RedisContainer("redis:8-alpine").start();
  const redis = new Redis(server.getConnectionUrl());
  try {
    const tickets = new Tickets(redis, vault);
    const id = await tickets.issue("code", "sensitive fixture");
    const [key] = await redis.keys("connect:code:*");
    const value = await redis.get(key!);
    expect(value).not.toContain("sensitive fixture");
    expect(() => vault.open("another", value!, z.string())).toThrow();
    expect(await tickets.take("other", id, z.string())).toBeUndefined();
    expect(await tickets.take("code", id, z.string())).toBe("sensitive fixture");
    expect(await tickets.take("code", id, z.string())).toBeUndefined();
  } finally {
    redis.disconnect();
    await server.stop();
  }
});

it("isolates tenants, serializes upstream refresh, detects replay and rejects expired or revoked tokens", async () => {
  const db = await database();
  try {
    const operator = new Registry(db.owner);
    for (const name of ["one", "two"])
      await operator.manage(["add", name, name + ".example", name]);
    const one = (await operator.lookup("one.example"))!,
      two = (await operator.lookup("two.example"))!;
    const prior = {
      access: "private-access",
      refresh: "private-refresh",
      scope: "whoami",
      expires: Date.now() - 1,
    };
    const renew = vi.fn(async (_host: string, _app: string, p: Credentials) => ({
      ...p,
      access: "renewed",
      expires: Date.now() + 60000,
    }));
    const sessions = new Connections(db.pool, vault, renew);
    const pair = (await sessions.create(one, "claude", prior))!;
    expect(await db.pool.query("SELECT * FROM connect.connections")).toMatchObject({ rows: [] });
    const tx = await db.pool.connect();
    try {
      await tx.query("BEGIN");
      await tx.query("select set_config('app.agency_id',$1,true)", [two.id]);
      expect((await tx.query("SELECT * FROM connect.connections")).rows).toEqual([]);
      await tx.query("select set_config('app.agency_id',$1,true)", [one.id]);
      const rows = await tx.query("SELECT credentials FROM connect.connections");
      expect(rows.rows).toHaveLength(1);
      expect(rows.rows[0].credentials).not.toContain("private");
    } finally {
      await tx.query("ROLLBACK");
      tx.release();
    }
    const calls = await Promise.all([
      sessions.resolve(pair.access_token),
      sessions.resolve(pair.access_token),
    ]);
    expect(calls.map((r) => r?.host)).toEqual(["one.example", "one.example"]);
    expect(renew).toHaveBeenCalledTimes(1);
    expect(await sessions.resolve(pair.refresh_token)).toBeUndefined();
    expect(await sessions.refresh(pair.refresh_token, "chatgpt")).toBeUndefined();
    const fresh = (await sessions.refresh(pair.refresh_token, "claude"))!;
    expect(await sessions.resolve(pair.access_token)).toBeUndefined();
    expect(await sessions.resolve(fresh.access_token)).toBeDefined();
    expect(await sessions.refresh(pair.refresh_token, "claude")).toBeUndefined();
    expect(await sessions.resolve(fresh.access_token)).toBeUndefined();
    const second = (await sessions.create(two, "chatgpt", prior))!;
    await db.owner.query("UPDATE connect.connections SET access_until=now()-interval '1 minute'");
    expect(await sessions.resolve(second.access_token)).toBeUndefined();
    await sessions.revoke(second.refresh_token, "chatgpt");
    expect(await sessions.refresh(second.refresh_token, "chatgpt")).toBeUndefined();
    await sessions.create(two, "chatgpt", prior);
    await db.owner.query("UPDATE connect.connections SET expires_at=now()-interval '1 minute'");
    const valid = (await sessions.create(two, "chatgpt", prior))!;
    const last = (await sessions.create(one, "claude", prior))!;
    await operator.manage(["disable", "one"]);
    await operator.manage(["enable", "one"]);
    expect(await sessions.prune()).toBe(2);
    expect(await sessions.prune()).toBe(0);
    expect(await sessions.resolve(valid.access_token)).toBeDefined();
    expect(await sessions.resolve(last.access_token)).toBeUndefined();
    expect(await sessions.create(one, "claude", prior)).toBeUndefined();
  } finally {
    await db.close();
  }
});

it("never sends a previously approved credential to a reassigned portal hostname", async () => {
  const db = await database();
  try {
    const operator = new Registry(db.owner);
    await operator.manage(["add", "one", "one.example", "One"]);
    const company = (await operator.lookup("one.example"))!;
    const renew = vi.fn(async () => undefined);
    const sessions = new Connections(db.pool, vault, renew);
    const grant = (await sessions.create(company, "claude", {
      access: "local",
      refresh: "local",
      scope: "whoami",
      expires: Date.now() - 1,
    }))!;
    await db.owner.query("UPDATE connect.agencies SET host='reassigned.example' WHERE id=$1", [
      company.id,
    ]);
    expect(await sessions.resolve(grant.access_token)).toBeUndefined();
    expect(await sessions.refresh(grant.refresh_token, "claude")).toBeUndefined();
    expect(renew).not.toHaveBeenCalled();
  } finally {
    await db.close();
  }
});
