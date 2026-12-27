import { z } from "zod";
import { inviteClientSchema } from "../../clients/requests";
import type { AccessScope } from "../../connected-apps/access";
import { leadNoteSchema, leadStatusSchema } from "../../inquiries/requests";
import { recordId } from "../paging";

export const inquiryChanges = {
  set_lead_status: "leads:write",
  add_lead_note: "leads:write",
  make_lead_client: "leads:write",
  mark_inquiry_read: "leads:write",
  // The copy starts closed, which is all the older area promises.
  duplicate_inquiry: "inquiries:write",
} as const satisfies Record<string, AccessScope>;

const target = z.strictObject({ id: recordId });
export const inquiryChangeInputs = {
  set_lead_status: leadStatusSchema.extend({ id: recordId }).strict(),
  add_lead_note: leadNoteSchema.extend({ id: recordId }).strict(),
  make_lead_client: inviteClientSchema.extend({ id: recordId }).strict(),
  mark_inquiry_read: target,
  duplicate_inquiry: target,
} satisfies Record<keyof typeof inquiryChanges, z.ZodObject>;
