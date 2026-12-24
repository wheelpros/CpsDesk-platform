import { and, eq } from "drizzle-orm";
import { recordAudit } from "../audit-log";
import type { Db, TenantTx } from "../client";
import { hasJoined } from "../joined";
import { agencies, users } from "../schema";
import type { DbLocale } from "../schema/core/locales";
import { AgencyExistsError, takingName } from "./errors";
import { enterAgency, PLATFORM } from "./platform-actor";

export interface NewAgency {
  subdomain: string;
  name: string;
  nameAr: string | null;
  defaultLocale: DbLocale;
  /** Null keeps the default as a starting guess that the Director's browser may correct. */
  timeZone: string | null;
  brandColor: string | null;
  director: { name: string; email: string };
}

/** Where a new agency's Director stands: still to be invited, or already in. */
export interface PreparedAgency {
  agencyId: string;
  isNew: boolean;
  directorHasJoined: boolean;
}

/**
 * Creates an agency and its Director, who has not joined until they accept
 * the invitation. Both rows commit together. Asking again for the same
 * subdomain and Director finds the agency made the first time, so a run that
 * stopped halfway can simply be repeated. Run as cps_owner: the API's role
 * can't insert agencies. Permissions, storage and settings need no rows: an
 * agency without any follows the defaults.
 */
export async function prepareAgency(db: Db, input: NewAgency): Promise<PreparedAgency> {
  return takingName(input.subdomain, () => db.transaction((tx) => createOrFind(tx, input)));
}

async function createOrFind(tx: TenantTx, input: NewAgency): Promise<PreparedAgency> {
  const [created] = await tx
    .insert(agencies)
    .values({
      subdomain: input.subdomain,
      name: input.name,
      nameAr: input.nameAr,
      defaultLocale: input.defaultLocale,
      brandColor: input.brandColor,
      ...(input.timeZone && { timeZone: input.timeZone, timeZoneSetAt: new Date() }),
    })
    .onConflictDoNothing({ target: agencies.subdomain })
    .returning({ id: agencies.id });
  if (!created) return findPrepared(tx, input);

  await enterAgency(tx, created.id);
  await tx.insert(users).values({
    agencyId: created.id,
    kind: "staff",
    role: "director",
    name: input.director.name,
    email: input.director.email,
  });
  await recordAudit(tx, created.id, PLATFORM, {
    action: "agency.created",
    targetType: "agency",
    targetId: created.id,
    after: { name: input.name, subdomain: input.subdomain },
  });
  return { agencyId: created.id, isNew: true, directorHasJoined: false };
}

async function findPrepared(tx: TenantTx, input: NewAgency): Promise<PreparedAgency> {
  const [agency] = await tx
    .select({ id: agencies.id })
    .from(agencies)
    .where(and(eq(agencies.subdomain, input.subdomain), eq(agencies.status, "active")));
  if (!agency) throw new AgencyExistsError(input.subdomain);

  await enterAgency(tx, agency.id);
  const [director] = await tx
    .select({
      email: users.email,
      passwordHash: users.passwordHash,
      googleSubject: users.googleSubject,
      lastSignInAt: users.lastSignInAt,
    })
    .from(users)
    .where(and(eq(users.agencyId, agency.id), eq(users.role, "director")));
  if (director?.email.toLowerCase() !== input.director.email.toLowerCase())
    throw new AgencyExistsError(input.subdomain);
  return {
    agencyId: agency.id,
    isNew: false,
    directorHasJoined: hasJoined(director),
  };
}
