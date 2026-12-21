import type { Pool } from "pg";
import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/);
const host = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/)
  .refine((h) => !/(^|\.)(localhost|internal|local|home|arpa)$/.test(h) && h !== "mcp.cpsdesk.com");
const agency = z.object({ id: z.uuid(), host, revision: z.number().int().positive() });
export type Company = z.infer<typeof agency>;

// The directory is operator-managed. No request creates a host or overrides its location.
export class Registry {
  constructor(private pool: Pool) {}
  async ready() {
    await this.pool.query("SELECT id FROM connect.agencies LIMIT 0");
    const { rows } = await this.pool.query(
      "SELECT row_security_active('connect.connections') AND NOT has_table_privilege('connect.agencies','INSERT,UPDATE,DELETE') AS isolated",
    );
    if (rows[0]?.isolated !== true) throw new Error("Use the restricted runtime role");
  }
  async lookup(input: string) {
    const parsed = host.safeParse(input);
    if (!parsed.success) return;
    const { rows } = await this.pool.query(
      "SELECT id,host,revision FROM connect.agencies WHERE enabled AND host=$1",
      [parsed.data],
    );
    return rows[0] ? agency.parse(rows[0]) : undefined;
  }
  async current(a: Company) {
    const row = await this.lookup(a.host);
    return row?.id === a.id && row.revision === a.revision;
  }
  async manage(args: string[]) {
    const [action, id, domain, name] = args;
    const key = slug.parse(id);
    if (action === "add" && args.length === 4) {
      await this.pool.query("INSERT INTO connect.agencies(slug,host,name) VALUES ($1,$2,$3)", [
        key,
        host.parse(domain),
        z.string().trim().min(1).max(120).parse(name),
      ]);
      return;
    }
    if (args.length !== 2 || !["enable", "disable", "remove"].includes(action ?? "")) throw Error();
    const result =
      action === "remove"
        ? await this.pool.query("DELETE FROM connect.agencies WHERE slug=$1 AND NOT enabled", [key])
        : await this.pool.query(
            "UPDATE connect.agencies SET enabled=$2,revision=revision+1 WHERE slug=$1 AND enabled<>$2",
            [key, action === "enable"],
          );
    if (result.rowCount !== 1) throw Error();
  }
}
