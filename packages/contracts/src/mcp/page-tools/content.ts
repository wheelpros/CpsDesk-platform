import { z } from "zod";
import { myPostNoteSchema, updatePostSchema } from "../../content/requests";
import { askApprovalSchema } from "../../shared/approvals";
import type { AccessScope } from "../../connected-apps/access";
import { recordId } from "../paging";

export const contentChanges = {
  schedule_post: "content_management:write",
  update_published_post: "content_management:write",
  ask_post_approval: "content_management:write",
  withdraw_post_approval: "content_management:write",
  set_my_post_note: "work_notes:write",
} as const satisfies Record<string, AccessScope>;

const target = z.strictObject({ id: recordId });
const { date, time } = updatePostSchema.shape;
export const contentChangeInputs = {
  schedule_post: target.extend({ date: date.unwrap(), time: time.unwrap() }),
  update_published_post: updatePostSchema
    .omit({
      version: true,
      saveKey: true,
      publishNow: true,
      keepDraft: true,
      date: true,
      time: true,
    })
    .partial()
    .extend({ id: recordId })
    .strict(),
  ask_post_approval: askApprovalSchema.extend({ id: recordId }).strict(),
  withdraw_post_approval: target,
  set_my_post_note: myPostNoteSchema.extend({ id: recordId }).strict(),
} satisfies Record<keyof typeof contentChanges, z.ZodObject>;
