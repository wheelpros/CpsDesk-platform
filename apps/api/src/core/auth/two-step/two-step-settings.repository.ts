import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  count,
  emailCodes,
  eq,
  inArray,
  isNull,
  lt,
  or,
  recordAudit,
  recoveryCodes,
  sessions,
  twoStepSettings,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import type { TwoStepMethod } from "@cpsdesk/contracts";
import { DB } from "../../database/database.module";
import { endDeviceTrust, forgetDevices } from "../devices/known-devices.repository";
import type { UserRow } from "../sessions/sessions.repository";

export type TwoStepSettings = typeof twoStepSettings.$inferSelect;

export interface NewTwoStep {
  userId: string;
  method: TwoStepMethod;
  sealedSecret: string | null;
  lastUsedStep: number | null;
  recoveryHashes: string[];
}

/** What new settings may take the place of. */
export interface Replacing {
  /** None on a first set-up. Settings with any other method stay as they are. */
  methods: readonly TwoStepMethod[];
  /** Whether browsers trusted under the old settings ask for a code again. */
  endsTrust: boolean;
}

/** two_step_settings and recovery_codes. Scoped to one agency. */
@Injectable()
export class TwoStepSettingsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async find(agencyId: string, userId: string): Promise<TwoStepSettings | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx.select().from(twoStepSettings).where(eq(twoStepSettings.userId, userId)),
    );
    return rows[0] ?? null;
  }

  async recoveryCodesLeft(agencyId: string, userId: string): Promise<number> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx.select({ n: count() }).from(recoveryCodes).where(eq(recoveryCodes.userId, userId)),
    );
    return row!.n;
  }

  /**
   * Turns two-step sign-in on, or swaps the phone or method. False when
   * someone else set it up first, in another browser.
   */
  async save(
    agencyId: string,
    { recoveryHashes, ...settings }: NewTwoStep,
    replacing: Replacing,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      await tx
        .delete(twoStepSettings)
        .where(
          and(
            eq(twoStepSettings.userId, settings.userId),
            inArray(twoStepSettings.method, [...replacing.methods]),
          ),
        );
      const saved = await tx
        .insert(twoStepSettings)
        .values({ agencyId, ...settings })
        .onConflictDoNothing()
        .returning({ id: twoStepSettings.id });
      if (!saved.length) return false;
      if (replacing.endsTrust) await endDeviceTrust(tx, settings.userId);
      await replaceRecoveryCodes(tx, agencyId, settings.userId, recoveryHashes);
      await recordAudit(tx, agencyId, actor, {
        action: "auth.two_step_set_up",
        targetType: "user",
        targetId: settings.userId,
        after: { method: settings.method },
      });
      return true;
    });
  }

  async renewRecoveryCodes(
    agencyId: string,
    userId: string,
    hashes: string[],
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await replaceRecoveryCodes(tx, agencyId, userId, hashes);
      await recordAudit(tx, agencyId, actor, {
        action: "auth.recovery_codes_renewed",
        targetType: "user",
        targetId: userId,
      });
    });
  }

  /** Notes the time step of an accepted app code. False when that step was used already. */
  async useStep(agencyId: string, userId: string, step: number): Promise<boolean> {
    const used = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(twoStepSettings)
        .set({ lastUsedStep: step })
        .where(
          and(
            eq(twoStepSettings.userId, userId),
            or(isNull(twoStepSettings.lastUsedStep), lt(twoStepSettings.lastUsedStep, step)),
          ),
        )
        .returning({ id: twoStepSettings.id }),
    );
    return used.length > 0;
  }

  async spendRecoveryCode(
    agencyId: string,
    userId: string,
    codeHash: string,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const spent = await tx
        .delete(recoveryCodes)
        .where(and(eq(recoveryCodes.userId, userId), eq(recoveryCodes.codeHash, codeHash)))
        .returning({ id: recoveryCodes.id });
      if (!spent.length) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "auth.recovery_code_used",
        targetType: "user",
        targetId: userId,
      });
      return true;
    });
  }

  async recordFailure(agencyId: string, userId: string, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      recordAudit(tx, agencyId, actor, {
        action: "auth.two_step_failed",
        targetType: "user",
        targetId: userId,
      }),
    );
  }

  /**
   * For someone who lost their phone and their codes: they set two-step up
   * again at their next sign-in. Whoever holds the phone may be signed in, so
   * every session ends and no browser is trusted. Null when there is no such
   * person or nothing to reset.
   */
  async reset(agencyId: string, userId: string, actor: Actor): Promise<UserRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const removed = await tx
        .delete(twoStepSettings)
        .where(eq(twoStepSettings.userId, userId))
        .returning({ id: twoStepSettings.id });
      if (!removed.length) return null;
      await tx.delete(recoveryCodes).where(eq(recoveryCodes.userId, userId));
      await tx.delete(emailCodes).where(eq(emailCodes.userId, userId));
      await tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
      await forgetDevices(tx, userId);
      await recordAudit(tx, agencyId, actor, {
        action: "auth.two_step_reset",
        targetType: "user",
        targetId: userId,
      });
      const [person] = await tx.select().from(users).where(eq(users.id, userId));
      return person ?? null;
    });
  }
}

async function replaceRecoveryCodes(
  tx: TenantTx,
  agencyId: string,
  userId: string,
  hashes: string[],
) {
  await tx.delete(recoveryCodes).where(eq(recoveryCodes.userId, userId));
  await tx.insert(recoveryCodes).values(hashes.map((codeHash) => ({ agencyId, userId, codeHash })));
}
