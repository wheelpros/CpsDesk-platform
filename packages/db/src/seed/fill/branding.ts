import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { agencies, agencyLogos } from "../../schema";
import { withTenant, type Db } from "../../client";
import type { DemoCast } from "../data/demo-agencies";
import { assetUrl } from "../../demo-assets";

/** The demo colour, support contact and logos, written every run so an older local database picks them up. */
export async function seedBranding(db: Db, agencyId: string, demo: DemoCast) {
  await db
    .update(agencies)
    .set({
      brandColor: demo.brandColor,
      supportEmail: demo.support?.email ?? null,
      supportWhatsapp: demo.support?.whatsapp ?? null,
    })
    .where(eq(agencies.id, agencyId));
  await withTenant(db, agencyId, async (tx) => {
    for (const [variant, file] of Object.entries(demo.logos) as ["light" | "dark", string][]) {
      const content = await readFile(assetUrl(file));
      const logo = {
        contentType: "image/png" as const,
        content,
        sha256: createHash("sha256").update(content).digest("hex"),
      };
      await tx
        .insert(agencyLogos)
        .values({ agencyId, variant, ...logo })
        .onConflictDoUpdate({ target: [agencyLogos.agencyId, agencyLogos.variant], set: logo });
    }
  });
}
