import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { agencies, agencyLogos } from "../schema";
import { withTenant, type Db } from "../client";
import type { DemoAgency } from "./data/demo-agencies";
import { assetUrl } from "../demo-assets";

/** The demo colour and logos, written every run so an older local database picks them up. */
export async function seedBranding(db: Db, demo: DemoAgency) {
  const [agency] = await db
    .update(agencies)
    .set({ brandColor: demo.brandColor })
    .where(eq(agencies.subdomain, demo.subdomain))
    .returning({ id: agencies.id });
  await withTenant(db, agency!.id, async (tx) => {
    for (const [variant, file] of Object.entries(demo.logos) as ["light" | "dark", string][]) {
      const content = await readFile(assetUrl(file));
      const logo = {
        contentType: "image/png" as const,
        content,
        sha256: createHash("sha256").update(content).digest("hex"),
      };
      await tx
        .insert(agencyLogos)
        .values({ agencyId: agency!.id, variant, ...logo })
        .onConflictDoUpdate({ target: [agencyLogos.agencyId, agencyLogos.variant], set: logo });
    }
  });
}
