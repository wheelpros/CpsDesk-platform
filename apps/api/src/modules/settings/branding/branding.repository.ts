import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { LogoVariant } from "@cpsdesk/contracts";
import {
  agencies,
  agencyLogos,
  and,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { WebpImage } from "../../../core/storage/image/reencode-image";

/** The agency's logos and colour, as Settings > Branding changes them. */
@Injectable()
export class BrandingRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async saveLogo(agencyId: string, variant: LogoVariant, image: WebpImage, actor: Actor) {
    const sha256 = createHash("sha256").update(image.content).digest("hex");
    const row = { ...image, sha256, updatedAt: new Date() };
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .insert(agencyLogos)
        .values({ agencyId, variant, ...row })
        .onConflictDoUpdate({ target: [agencyLogos.agencyId, agencyLogos.variant], set: row });
      await recordAudit(tx, agencyId, actor, {
        action: "agency.logo_changed",
        targetType: "agency",
        targetId: agencyId,
      });
    });
  }

  async removeLogo(agencyId: string, variant: LogoVariant, actor: Actor) {
    await withTenant(this.db, agencyId, async (tx) => {
      const removed = await tx
        .delete(agencyLogos)
        .where(and(eq(agencyLogos.agencyId, agencyId), eq(agencyLogos.variant, variant)))
        .returning({ variant: agencyLogos.variant });
      if (!removed.length) return;
      await recordAudit(tx, agencyId, actor, {
        action: "agency.logo_removed",
        targetType: "agency",
        targetId: agencyId,
      });
    });
  }

  async setColor(agencyId: string, color: string | null, actor: Actor): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select({ color: agencies.brandColor })
        .from(agencies)
        .where(eq(agencies.id, agencyId))
        .for("update");
      await tx.update(agencies).set({ brandColor: color }).where(eq(agencies.id, agencyId));
      if (before!.color !== color) {
        await recordAudit(tx, agencyId, actor, {
          action: "agency.brand_color_changed",
          targetType: "agency",
          targetId: agencyId,
          before: { color: before!.color },
          after: { color },
        });
      }
      return color;
    });
  }
}
