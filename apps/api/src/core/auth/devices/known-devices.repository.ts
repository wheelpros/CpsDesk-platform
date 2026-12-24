import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  gt,
  isNull,
  knownDevices,
  ne,
  pendingSignIns,
  sql,
  users,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../database/database.module";

/** How a browser relates to the person signing in on it. */
export type DeviceStanding = "first" | "new" | "known";

/** Browsers people have signed in on before. Scoped to one agency. */
@Injectable()
export class KnownDevicesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Whether the person behind this address has signed in on this browser before. */
  async isKnownFor(agencyId: string, email: string, tokenHash: string): Promise<boolean> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: knownDevices.id })
        .from(knownDevices)
        .innerJoin(users, eq(users.id, knownDevices.userId))
        .where(
          and(
            eq(knownDevices.tokenHash, tokenHash),
            isNull(knownDevices.forgottenAt),
            sql`lower(${users.email}) = lower(${email})`,
          ),
        ),
    );
    return rows.length > 0;
  }

  /** Skips the two-step code on a browser the person is signed in on, until then. */
  async trust(agencyId: string, userId: string, tokenHash: string, until: Date): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(knownDevices)
        .set({ trustedUntil: until })
        .where(and(eq(knownDevices.userId, userId), eq(knownDevices.tokenHash, tokenHash))),
    );
  }

  async isTrusted(agencyId: string, userId: string, tokenHash: string): Promise<boolean> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: knownDevices.id })
        .from(knownDevices)
        .where(
          and(
            eq(knownDevices.userId, userId),
            eq(knownDevices.tokenHash, tokenHash),
            isNull(knownDevices.forgottenAt),
            gt(knownDevices.trustedUntil, new Date()),
          ),
        ),
    );
    return rows.length > 0;
  }
}

/** Notes a sign-in on this browser, and says whether the person had used it before. */
export async function rememberDevice(
  tx: TenantTx,
  agencyId: string,
  device: { userId: string; tokenHash: string },
): Promise<DeviceStanding> {
  const seen = await tx
    .select({ tokenHash: knownDevices.tokenHash, forgottenAt: knownDevices.forgottenAt })
    .from(knownDevices)
    .where(eq(knownDevices.userId, device.userId));
  await tx
    .insert(knownDevices)
    .values({ agencyId, ...device })
    .onConflictDoUpdate({
      target: [knownDevices.agencyId, knownDevices.userId, knownDevices.tokenHash],
      set: { lastSeenAt: new Date(), forgottenAt: null },
    });
  if (!seen.length) return "first";
  return seen.some((row) => row.tokenHash === device.tokenHash && !row.forgottenAt)
    ? "known"
    : "new";
}

/** Every browser asks the person for a two-step code again. */
export async function endDeviceTrust(tx: TenantTx, userId: string): Promise<void> {
  await tx.update(knownDevices).set({ trustedUntil: null }).where(eq(knownDevices.userId, userId));
}

/**
 * After a password change nothing but the browser that made it is still known.
 * None skips the two-step code any more, and a sign-in that got the old
 * password right can't be finished.
 */
export async function forgetDevices(
  tx: TenantTx,
  userId: string,
  keepTokenHash?: string | null,
): Promise<void> {
  await tx.delete(pendingSignIns).where(eq(pendingSignIns.userId, userId));
  await endDeviceTrust(tx, userId);
  await tx
    .update(knownDevices)
    .set({ forgottenAt: new Date() })
    .where(
      and(
        eq(knownDevices.userId, userId),
        isNull(knownDevices.forgottenAt),
        keepTokenHash ? ne(knownDevices.tokenHash, keepTokenHash) : undefined,
      ),
    );
}
