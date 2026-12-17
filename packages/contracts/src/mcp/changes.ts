import { LOGO_VARIANTS } from "../settings/branding/requests";
import {
  slideTextSchema,
  updateSlideSchema,
  reorderSlidesSchema,
} from "../settings/slides/requests";
import { teamFormInputs } from "../team-forms/mcp";
import { adminAreas, adminInputs } from "./admin-changes";
import { sharedAreas, sharedInputs } from "./shared-changes";
import { z } from "zod";
import type { AccessScope } from "../connected-apps/access";
import { myPhaseStatusSchema } from "../phases/requests";
import { clientNoteSchema } from "../clients/requests";
import { createPostSchema, myPostStatusSchema } from "../content/requests";
import { createFormSchema } from "../forms/requests";
import { createInquirySchema } from "../inquiries/requests";
import { markChatSchema } from "../messages/requests";
import { readAllSchema } from "../notifications/requests";
import {
  createOwnReportSchema,
  activityWorkSchema,
  plannedActivitySchema,
  endOfDaySchema,
} from "../reports/requests";

export const imageAreas = {
  set_logo: "branding:write",
  add_login_slide: "branding:write",
  update_login_slide: "branding:write",
  reorder_login_slides: "branding:write",
  remove_login_slide: "branding:write",
  set_my_photo: "profile_photo:write",
} as const;
export { adminAreas };
export const personalAreas = {
  mark_notifications_read: "notifications:write",
  mark_chat_read: "messages:write",
  mark_client_chat_read: "messages:write",
  save_my_client_note: "client_notes:write",
  set_my_phase_status: "projects:write",
  set_my_post_status: "content:write",
  create_content_draft: "content:write",
  update_content_draft: "content:write",
  create_form_draft: "forms:write",
  update_form: "forms:write",
  create_inquiry_draft: "inquiries:write",
  plan_my_activity_report: "reports:write",
  update_report_activity: "reports:write",
  add_report_activity: "reports:write",
  remove_report_activity: "reports:write",
  save_end_of_day: "reports:write",
} as const satisfies Record<string, AccessScope>;
export const teamFormAreas = {
  send_team_form: "team_forms:write",
  close_team_form: "team_forms:write",
  answer_team_form: "team_form_answers:write",
} as const satisfies Record<string, AccessScope>;
export const changeAreas = {
  ...personalAreas,
  ...sharedAreas,
  ...adminAreas,
  ...imageAreas,
  ...teamFormAreas,
};
export type ChangeName = keyof typeof changeAreas;
export const changeNames = Object.keys(changeAreas) as ChangeName[];
export const confirmInput = z.strictObject({
  code: z.string().regex(/^[\w-]{43}$/),
  summary: z.string().min(1).max(16000),
});
const id = z.uuid();
const chat = markChatSchema.pick({ seq: true }).extend({ id }).strict();
const draft = createPostSchema
  .omit({ publishNow: true, date: true, time: true, idempotencyKey: true })
  .strict();
const item = { reportId: id, activityId: id };
const imageUrl = z.string().min(1).max(4096);
export const textDraftInputs = {
  create_content_draft: draft,
  update_content_draft: draft.extend({ id }),
};
const linkedDraft = draft.extend({ imageUrl: imageUrl.optional() });
export const changeInputs = {
  set_logo: z.strictObject({ variant: z.enum(LOGO_VARIANTS), imageUrl }),
  add_login_slide: slideTextSchema.extend({ imageUrl }).strict(),
  update_login_slide: updateSlideSchema.extend({ id }).strict(),
  reorder_login_slides: reorderSlidesSchema.strict(),
  remove_login_slide: z.strictObject({ id }),
  set_my_photo: z.strictObject({ imageUrl }),
  ...sharedInputs,
  ...adminInputs,
  ...teamFormInputs,
  mark_notifications_read: readAllSchema
    .extend({ id: id.optional(), all: z.literal(true).optional() })
    .strict()
    .refine((q) => (q.id ? !q.all && !q.category : q.all)),
  mark_chat_read: chat,
  mark_client_chat_read: chat,
  save_my_client_note: clientNoteSchema.extend({ id }).strict(),
  set_my_phase_status: myPhaseStatusSchema.extend({ projectId: id, id }).strict(),
  set_my_post_status: myPostStatusSchema.extend({ id }).strict(),
  create_content_draft: linkedDraft,
  update_content_draft: linkedDraft.extend({ id }),
  create_form_draft: createFormSchema.strict(),
  update_form: createFormSchema.extend({ id }).strict(),
  create_inquiry_draft: createInquirySchema
    .safeExtend({ takingAnswers: z.literal(false) })
    .strict(),
  plan_my_activity_report: createOwnReportSchema.omit({ idempotencyKey: true }).strict(),
  update_report_activity: activityWorkSchema.extend(item).strict(),
  add_report_activity: plannedActivitySchema.extend({ reportId: id }).strict(),
  remove_report_activity: z.strictObject(item),
  save_end_of_day: z.strictObject({ reportId: id, endOfDay: endOfDaySchema }),
} satisfies Record<ChangeName, z.ZodObject>;
export const changeReceipt = z.strictObject({
  status: z.literal("applied"),
  tool: z.enum(changeNames),
  id: z.uuid().optional(),
});

/** Pending details are for display only. The server keeps the actual arguments. */
export const pendingChange = z.strictObject({
  status: z.literal("pending"),
  code: confirmInput.shape.code,
  expiresAt: z.iso.datetime(),
  warning: z.string(),
  instruction: z.string(),
  untrusted_content: z.strictObject({ summary: confirmInput.shape.summary }),
});
