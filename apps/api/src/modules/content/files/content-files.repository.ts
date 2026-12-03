import { Inject, Injectable } from "@nestjs/common";
import { CONTENT_FILE_LIMIT, CONTENT_IMAGE_LIMIT } from "@cpsdesk/contracts";
import {
  and,
  contentFiles,
  contentPosts,
  count,
  eq,
  inArray,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { PutResult } from "../../../core/storage/storage.service";
import { postScope } from "../content-scope";
import type { ContentViewer } from "../content-viewer";
import type { ContentFileRow } from "../posts/posts.repository";

export interface NewContentFile extends PutResult {
  postId: string;
  purpose: ContentFileRow["purpose"];
  name: string;
  contentType: string;
}

export type AddOutcome = "added" | "full" | "gone";

/** Pictures the client reviewed: changing them means the approval no longer covers the post. */
const markEdited = sql`case when "content_posts"."approval" = 'approved' then 'edited'
  else "content_posts"."approval" end`;

/** content_files rows. The post is locked first, so two uploads can't both take the last place. */
@Injectable()
export class ContentFilesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async add(agencyId: string, file: NewContentFile, actor: Actor): Promise<AddOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [post] = await tx
        .select({ id: contentPosts.id })
        .from(contentPosts)
        .where(eq(contentPosts.id, file.postId))
        .for("update");
      if (!post) return "gone";
      const [held] = await tx
        .select({ n: count() })
        .from(contentFiles)
        .where(and(eq(contentFiles.postId, file.postId), eq(contentFiles.purpose, file.purpose)));
      const limit = file.purpose === "image" ? CONTENT_IMAGE_LIMIT : CONTENT_FILE_LIMIT;
      if (held!.n >= limit) return "full";
      const [row] = await tx
        .insert(contentFiles)
        .values({
          agencyId,
          postId: file.postId,
          purpose: file.purpose,
          position: held!.n,
          name: file.name,
          contentType: file.contentType,
          sizeBytes: file.sizeBytes,
          sha256: file.sha256,
          storageKey: file.key,
          createdBy: actor.userId,
        })
        .returning({ id: contentFiles.id });
      if (file.purpose === "image") {
        await tx
          .update(contentPosts)
          .set({ approval: markEdited })
          .where(eq(contentPosts.id, file.postId));
      }
      await recordAudit(tx, agencyId, actor, {
        action: "content.file_added",
        targetType: "content_post",
        targetId: file.postId,
        after: { fileId: row!.id, purpose: file.purpose, name: file.name },
      });
      return "added";
    });
  }

  /** Removes one file of the post; returns its object's key, or null when there's no such file. */
  async remove(
    agencyId: string,
    postId: string,
    fileId: string,
    actor: Actor,
  ): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [removed] = await tx
        .delete(contentFiles)
        .where(and(eq(contentFiles.id, fileId), eq(contentFiles.postId, postId)))
        .returning();
      if (!removed) return null;
      if (removed.purpose === "image") {
        await tx
          .update(contentPosts)
          .set({ approval: markEdited })
          .where(eq(contentPosts.id, postId));
      }
      await recordAudit(tx, agencyId, actor, {
        action: "content.file_removed",
        targetType: "content_post",
        targetId: postId,
        before: { fileId, purpose: removed.purpose, name: removed.name },
      });
      return removed.storageKey;
    });
  }

  /** The file, if the viewer may see its post and, for a client, it isn't the team's. */
  async findVisible(
    agencyId: string,
    viewer: ContentViewer,
    fileId: string,
  ): Promise<ContentFileRow | null> {
    const purposes = viewer.kind === "client" ? (["image", "client"] as const) : null;
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ file: contentFiles })
        .from(contentFiles)
        .innerJoin(contentPosts, eq(contentPosts.id, contentFiles.postId))
        .where(
          and(
            eq(contentFiles.id, fileId),
            postScope(viewer),
            purposes ? inArray(contentFiles.purpose, [...purposes]) : undefined,
          ),
        ),
    );
    return row?.file ?? null;
  }
}
