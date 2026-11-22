import { Inject, Injectable } from "@nestjs/common";
import { eq, recordAudit, userPhotos, users, withTenant, type Actor, type Db } from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

export type PhotoRow = typeof userPhotos.$inferSelect;

export interface PhotoOwner {
  kind: "staff" | "client";
  clientAccountId: string | null;
}

/** user_photos: one profile photo per person. */
@Injectable()
export class PhotosRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async save(
    agencyId: string,
    userId: string,
    photo: Pick<PhotoRow, "content" | "contentType" | "sha256">,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .insert(userPhotos)
        .values({ agencyId, userId, ...photo })
        .onConflictDoUpdate({
          target: [userPhotos.agencyId, userPhotos.userId],
          set: { ...photo, updatedAt: new Date() },
        });
      await recordAudit(tx, agencyId, actor, {
        action: "profile.photo_changed",
        targetType: "user",
        targetId: userId,
        after: { sha256: photo.sha256 },
      });
    });
  }

  async remove(agencyId: string, userId: string, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const removed = await tx.delete(userPhotos).where(eq(userPhotos.userId, userId)).returning();
      if (!removed.length) return;
      await recordAudit(tx, agencyId, actor, {
        action: "profile.photo_removed",
        targetType: "user",
        targetId: userId,
      });
    });
  }

  /** The photo and whose it is, so the service can decide who may see it. */
  async find(
    agencyId: string,
    userId: string,
  ): Promise<{ photo: PhotoRow; owner: PhotoOwner } | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          photo: userPhotos,
          owner: { kind: users.kind, clientAccountId: users.clientAccountId },
        })
        .from(userPhotos)
        .innerJoin(users, eq(users.id, userPhotos.userId))
        .where(eq(userPhotos.userId, userId)),
    );
    return rows[0] ?? null;
  }
}
