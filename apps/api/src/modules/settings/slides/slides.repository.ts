import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { SlideText, UpdateSlide } from "@cpsdesk/contracts";
import {
  asc,
  eq,
  loginSlides,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { WebpImage } from "../../../core/storage/image/reencode-image";

const listed = {
  id: loginSlides.id,
  title: loginSlides.title,
  subtitle: loginSlides.subtitle,
  hidden: loginSlides.hidden,
  sha256: loginSlides.sha256,
};
export type SlideRow = {
  id: string;
  title: string;
  subtitle: string | null;
  hidden: boolean;
  sha256: string;
};
export type SlideImageRow = Pick<
  typeof loginSlides.$inferSelect,
  "contentType" | "content" | "sha256"
>;

/** The sign-in slideshow, in the order the Director set. */
@Injectable()
export class SlidesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(agencyId: string): Promise<SlideRow[]> {
    return withTenant(this.db, agencyId, (tx) => listIn(tx));
  }

  async image(agencyId: string, id: string): Promise<SlideImageRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          contentType: loginSlides.contentType,
          content: loginSlides.content,
          sha256: loginSlides.sha256,
          hidden: loginSlides.hidden,
        })
        .from(loginSlides)
        .where(eq(loginSlides.id, id)),
    );
    return row && !row.hidden ? row : null;
  }

  /** Adds at the end; null when the slideshow is already full. */
  async add(
    agencyId: string,
    text: SlideText,
    image: WebpImage,
    limit: number,
    actor: Actor,
  ): Promise<SlideRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockSlideshow(tx, agencyId);
      const { rows } = await tx.execute<{ count: number; last: number }>(
        sql`select count(*)::int as count, coalesce(max(position), 0)::int as last from login_slides`,
      );
      const { count, last } = rows[0]!;
      if (count >= limit) return null;
      const sha256 = createHash("sha256").update(image.content).digest("hex");
      const [row] = await tx
        .insert(loginSlides)
        .values({ agencyId, ...text, ...image, sha256, position: last + 1 })
        .returning(listed);
      await recordAudit(tx, agencyId, actor, {
        action: "login_slide.added",
        targetType: "login_slide",
        targetId: row!.id,
        after: { title: text.title },
      });
      return row!;
    });
  }

  async update(agencyId: string, id: string, input: UpdateSlide, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select(listed)
        .from(loginSlides)
        .where(eq(loginSlides.id, id))
        .for("update");
      if (!before) return null;
      const [after] = await tx
        .update(loginSlides)
        .set(input)
        .where(eq(loginSlides.id, id))
        .returning(listed);
      await recordAudit(tx, agencyId, actor, {
        action: "login_slide.changed",
        targetType: "login_slide",
        targetId: id,
        before: { title: before.title, subtitle: before.subtitle },
        after: { title: after!.title, subtitle: after!.subtitle },
      });
      return after!;
    });
  }

  async remove(agencyId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [gone] = await tx
        .delete(loginSlides)
        .where(eq(loginSlides.id, id))
        .returning({ title: loginSlides.title });
      if (!gone) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "login_slide.removed",
        targetType: "login_slide",
        targetId: id,
        label: gone.title,
        clientAccountId: null,
        before: { title: gone.title },
      });
      return true;
    });
  }

  /** False unless ids are exactly the agency's slides. */
  async reorder(agencyId: string, ids: string[], actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockSlideshow(tx, agencyId);
      const current = await listIn(tx);
      const same =
        current.length === ids.length && current.every((slide) => ids.includes(slide.id));
      if (!same) return false;
      for (const [index, id] of ids.entries()) {
        await tx
          .update(loginSlides)
          .set({ position: index + 1 })
          .where(eq(loginSlides.id, id));
      }
      await recordAudit(tx, agencyId, actor, {
        action: "login_slide.reordered",
        targetType: "agency",
        targetId: agencyId,
      });
      return true;
    });
  }
}

function listIn(tx: TenantTx): Promise<SlideRow[]> {
  return tx
    .select(listed)
    .from(loginSlides)
    .orderBy(asc(loginSlides.position), asc(loginSlides.createdAt));
}

/** Two adds or reorders at once would otherwise pick the same position. */
async function lockSlideshow(tx: TenantTx, agencyId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtext('login_slides'), hashtext(${agencyId}))`,
  );
}
