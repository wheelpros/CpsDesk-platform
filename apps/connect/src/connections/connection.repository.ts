import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import type { Company } from "../companies/registry.repository.js";
import type { Vault } from "./vault.js";

export const appName = z.enum(["claude", "chatgpt"]);
export type App = z.infer<typeof appName>;
export const tokens = z.object({
  access: z.string().min(1).max(8192),
  refresh: z.string().min(1).max(8192),
  scope: z.string(),
  expires: z.number().int(),
});
export type Credentials = z.infer<typeof tokens>;
type Renew = (host: string, app: App, prior: Credentials) => Promise<Credentials | undefined>;
const handle = z.object({
  agency: z.uuid(),
  host: z.string(),
  revision: z.number().int().positive(),
  id: z.uuid(),
  generation: z.number().int().positive(),
});
type Handle = z.infer<typeof handle>;
const lifetime = 900;
const aad = (h: Handle, app: App) =>
  ["company", h.agency, h.host, h.revision, h.id, h.generation, app].join(":");
interface Row {
  host: string;
  app: App;
  generation: number;
  credentials: string;
  live: boolean;
  fresh: boolean;
  remaining: number;
}

async function withTenant<T>(pool: Pool, agency: string, run: (tx: PoolClient) => Promise<T>) {
  const tx = await pool.connect();
  try {
    await tx.query("BEGIN");
    await tx.query("SELECT set_config('app.agency_id',$1,true)", [agency]);
    const result = await run(tx);
    await tx.query("COMMIT");
    return result;
  } catch (e) {
    await tx.query("ROLLBACK");
    throw e;
  } finally {
    tx.release();
  }
}

export class Connections {
  constructor(
    private pool: Pool,
    private vault: Vault,
    private renew: Renew,
  ) {}
  private pair(h: Handle, scope: string, seconds = lifetime) {
    return {
      access_token: this.vault.seal("access", h),
      refresh_token: this.vault.seal("refresh", h),
      token_type: "Bearer",
      scope,
      expires_in: Math.min(seconds, lifetime),
    };
  }
  async create(company: Company, app: App, proof: Credentials) {
    const h = {
      agency: company.id,
      host: company.host,
      revision: company.revision,
      id: randomUUID(),
      generation: 1,
    };
    return withTenant(this.pool, company.id, async (tx) => {
      const result = await tx.query(
        `INSERT INTO connect.connections(agency_id,id,revision,app,credentials,access_until)
 SELECT id,$2,revision,$3,$4,now()+interval '15 minutes' FROM connect.agencies
 WHERE id=$1 AND host=$5 AND enabled AND revision=$6`,
        [
          company.id,
          h.id,
          app,
          this.vault.seal(aad(h, app), tokens.parse(proof)),
          company.host,
          company.revision,
        ],
      );
      if (result.rowCount === 1) return this.pair(h, proof.scope);
    });
  }

  private async locked<T>(
    kind: "access" | "refresh",
    token: string,
    app: App | undefined,
    run: (tx: PoolClient, h: Handle, row: Row, proof: Credentials) => Promise<T>,
  ) {
    let h: Handle;
    try {
      h = this.vault.open(kind, token, handle);
    } catch {
      return;
    }
    return withTenant(this.pool, h.agency, async (tx) => {
      const { rows } = await tx.query<Row>(
        `SELECT a.host,c.app,c.generation,c.credentials,
 (a.enabled AND a.host=$3 AND a.revision=$4 AND a.revision=c.revision AND c.expires_at>clock_timestamp()) AS live,
 c.access_until>clock_timestamp() AS fresh,
 floor(extract(epoch FROM c.expires_at-clock_timestamp()))::int AS remaining
 FROM connect.connections c JOIN connect.agencies a ON a.id=c.agency_id
 WHERE c.agency_id=$1 AND c.id=$2 FOR UPDATE OF c`,
        [h.agency, h.id, h.host, h.revision],
      );
      const row = rows[0];
      if (!row || (app && row.app !== app)) return;
      if (
        !row.live ||
        row.remaining < 1 ||
        (kind === "refresh" && row.generation !== h.generation)
      ) {
        await this.erase(tx, h);
        return;
      }
      if (row.generation !== h.generation || (kind === "access" && !row.fresh)) return;
      const proof = this.vault.open(aad(h, row.app), row.credentials, tokens);
      return run(tx, h, row, proof);
    });
  }
  private erase(tx: PoolClient, h: Handle) {
    return tx.query("DELETE FROM connect.connections WHERE agency_id=$1 AND id=$2", [
      h.agency,
      h.id,
    ]);
  }
  private async update(tx: PoolClient, h: Handle, row: Row, prior: Credentials, rotate: boolean) {
    const next = await this.renew(row.host, row.app, prior);
    if (!next) {
      await this.erase(tx, h);
      return;
    }
    const renewed = { ...h, generation: h.generation + Number(rotate) };
    // Each rotation keeps an active connection for another 14 days, up to 90 days from sign-in.
    const { rows } = await tx.query<Pick<Row, "remaining">>(
      `UPDATE connect.connections SET generation=$3,credentials=$4,
 access_until=CASE WHEN $5 THEN now()+interval '15 minutes' ELSE access_until END,
 expires_at=CASE WHEN $5 THEN least(now()+interval '14 days',created_at+interval '90 days') ELSE expires_at END
 WHERE agency_id=$1 AND id=$2
 RETURNING floor(extract(epoch FROM expires_at-now()))::int AS remaining`,
      [h.agency, h.id, renewed.generation, this.vault.seal(aad(renewed, row.app), next), rotate],
    );
    return { renewed, next, remaining: rows[0]?.remaining };
  }
  refresh(token: string, app: App) {
    return this.locked("refresh", token, app, async (tx, h, row, proof) => {
      const result = await this.update(tx, h, row, proof, true);
      if (result) return this.pair(result.renewed, result.next.scope, result.remaining);
    });
  }
  resolve(token: string) {
    return this.locked("access", token, undefined, async (tx, h, row, proof) => {
      const current =
        proof.expires > Date.now() + 15000
          ? proof
          : (await this.update(tx, h, row, proof, false))?.next;
      if (current)
        return {
          host: row.host,
          app: row.app,
          access: current.access,
          agency: h.agency,
          connection: h.id,
        };
    });
  }
  // Bound each transaction. Another replica may be cleaning or rotating this row.
  async prune() {
    let cursor: string | null = null;
    let deleted = 0;
    for (;;) {
      const page: { rows: { id: string }[] } = await this.pool.query(
        "SELECT id FROM connect.agencies WHERE ($1::uuid IS NULL OR id>$1) ORDER BY id LIMIT 50",
        [cursor],
      );
      for (const { id } of page.rows) {
        const result = await withTenant(this.pool, id, (tx) =>
          tx.query(
            `DELETE FROM connect.connections WHERE agency_id=$1 AND id IN (
            SELECT c.id FROM connect.connections c JOIN connect.agencies a ON a.id=c.agency_id
            WHERE c.agency_id=$1 AND (c.expires_at<=now() OR NOT a.enabled OR c.revision<>a.revision)
            ORDER BY c.expires_at LIMIT 500 FOR UPDATE OF c SKIP LOCKED)`,
            [id],
          ),
        );
        deleted += result.rowCount ?? 0;
        cursor = id;
      }
      if (page.rows.length < 50) return deleted;
    }
  }

  async revoke(token: string, app: App) {
    const remove = async (tx: PoolClient, h: Handle, row: Row, proof: Credentials) => {
      await this.erase(tx, h);
      return { host: row.host, refresh: proof.refresh };
    };
    return (
      (await this.locked("refresh", token, app, remove)) ??
      (await this.locked("access", token, app, remove))
    );
  }
}
