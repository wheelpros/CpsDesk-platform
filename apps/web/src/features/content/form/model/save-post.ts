import type { ContentFileKind, StaffPost } from "@cpsdesk/contracts";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { contentApi } from "../../content-api";
import { postBodyOf, type PostFormValues, type SaveIntent } from "./post-form-schema";

export interface PostSave {
  /** The post being edited; none for a new one. */
  post?: StaffPost;
  idempotencyKey: string;
  values: PostFormValues;
  intent: SaveIntent;
  files: Record<ContentFileKind, FileChanges>;
}

export interface PostSaved {
  id: string;
  /** Files the post was saved without: the post is kept, these can be tried again. */
  failedFiles: string[];
  /** Whether the client was asked to approve; false when it was asked for and failed. */
  askedApproval: boolean | null;
}

/**
 * Saves the post, then its files, then asks the client to approve it when
 * that was ticked. The post comes first because the rest hangs off it; a
 * file that fails doesn't undo the post, and is named instead.
 */
export async function savePost(save: PostSave): Promise<PostSaved> {
  const body = postBodyOf(save.values, save.intent);
  const id = save.post
    ? (await contentApi.update(save.post.id, { ...body, version: save.post.version })).id
    : (await contentApi.create({ ...body, idempotencyKey: save.idempotencyKey })).id;

  const failedFiles: string[] = [];
  for (const [kind, changes] of Object.entries(save.files) as [ContentFileKind, FileChanges][]) {
    for (const fileId of changes.remove) {
      await contentApi.removeFile(id, fileId).catch(() => failedFiles.push(fileId));
    }
    for (const file of changes.add) {
      await contentApi.addFile(id, kind, file).catch(() => failedFiles.push(file.name));
    }
  }

  const wantsApproval = save.values.askApproval && Boolean(save.values.clientId);
  const askedApproval = wantsApproval
    ? await contentApi
        .askApproval(id, {
          note: save.values.approvalNote.trim() || null,
          memberId: save.values.approver?.id ?? null,
        })
        .then(() => true)
        .catch(() => false)
    : null;
  return { id, failedFiles, askedApproval };
}
