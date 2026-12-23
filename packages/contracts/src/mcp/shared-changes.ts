import { z } from "zod";
import type { AccessScope } from "../connected-apps/access";
import { sendMessageSchema } from "../messages/requests";
import { editAnnouncementSchema, sendAnnouncementSchema } from "../announcements/requests";
import {
  createMeetingSchema,
  answerMeetingSchema,
  cancelMeetingSchema,
  createBookingRequestSchema,
  setMeetingTimeSchema,
} from "../meetings/requests";
import { createPhaseSchema } from "../phases/requests";
import { askApprovalSchema } from "../shared/approvals";
import { returnFormSchema } from "../forms/requests";
import { createInquirySchema } from "../inquiries/requests";
import { reviewReportSchema } from "../reports/requests";
import { updateMyProfileSchema } from "../profile/requests";
import { updateCompanyDetailsSchema } from "../settings/company/requests";

export const sharedAreas = {
  send_message: "chat_sending:write",
  send_client_message: "chat_sending:write",
  send_announcement: "announcements:write",
  edit_announcement: "announcements:write",
  delete_announcement: "announcements:write",
  propose_meeting: "meetings:write",
  add_meeting: "meetings:write",
  respond_to_meeting: "meetings:write",
  set_meeting_time: "meetings:write",
  cancel_meeting: "meetings:write",
  send_booking_request: "meetings:write",
  withdraw_booking_request: "meetings:write",
  resend_booking_request: "meetings:write",
  publish_content: "publishing:write",
  create_phase: "phases:write",
  update_phase: "phases:write",
  ask_phase_approval: "phases:write",
  withdraw_phase_approval: "phases:write",
  review_form: "form_review:write",
  update_inquiry: "inquiry_updates:write",
  close_activity_report: "report_submission:write",
  review_report_activity: "report_reviews:write",
  review_activity_report: "report_reviews:write",
  update_my_profile: "profile:write",
  update_website_address: "website:write",
} as const satisfies Record<string, AccessScope>;

const id = z.uuid();
const target = z.strictObject({ id });
const message = sendMessageSchema
  .pick({ body: true })
  .extend({ id: id.optional(), recipientId: id.optional() })
  .strict()
  .refine((q) => !!q.id !== !!q.recipientId);
const { attendee, topic, notes, startsAt, durationMinutes, timeZone } = createMeetingSchema.shape;
const meeting = z.strictObject({ attendee, topic, notes, startsAt, durationMinutes, timeZone });
const phase = createPhaseSchema.omit({ idempotencyKey: true }).extend({ projectId: id }).strict();
const review = reviewReportSchema.omit({ version: true }).extend({ reportId: id }).strict();
export const sharedInputs = {
  send_message: message,
  send_client_message: message.safeExtend({ memberId: id }),
  send_announcement: sendAnnouncementSchema
    .strict()
    .refine((input) => !input.everyone || !input.recipientIds.length),
  edit_announcement: editAnnouncementSchema.omit({ version: true }).extend({ id }).strict(),
  delete_announcement: target,
  propose_meeting: meeting.extend({ attendee: attendee.options[0] }),
  add_meeting: meeting,
  respond_to_meeting: answerMeetingSchema
    .omit({ version: true, force: true })
    .extend({ id })
    .strict(),
  set_meeting_time: setMeetingTimeSchema
    .omit({ topic: true, notes: true, version: true, force: true })
    .extend({ id })
    .strict(),
  cancel_meeting: cancelMeetingSchema.omit({ version: true }).extend({ id }).strict(),
  send_booking_request: createBookingRequestSchema.strict(),
  withdraw_booking_request: target,
  resend_booking_request: target,
  publish_content: target.extend({ clientId: id.nullable(), title: z.string().min(1) }),
  create_phase: phase,
  update_phase: phase.extend({ id }),
  ask_phase_approval: askApprovalSchema.extend({ projectId: id, id }).strict(),
  withdraw_phase_approval: target.extend({ projectId: id }),
  review_form: target
    .extend({
      decision: z.enum(["approve", "return"]),
      note: returnFormSchema.shape.note.optional(),
    })
    .refine((q) => (q.decision === "return" ? !!q.note : q.note === undefined)),
  update_inquiry: createInquirySchema.safeExtend({ id }).strict(),
  close_activity_report: z.strictObject({ reportId: id }),
  review_report_activity: z.strictObject({
    reportId: id,
    verdict: review.shape.verdicts.element,
    note: review.shape.note,
  }),
  review_activity_report: review,
  update_my_profile: updateMyProfileSchema.omit({ jobTitle: true }).strict(),
  update_website_address: updateCompanyDetailsSchema.pick({ websiteUrl: true }).strict(),
} satisfies Record<keyof typeof sharedAreas, z.ZodObject>;
