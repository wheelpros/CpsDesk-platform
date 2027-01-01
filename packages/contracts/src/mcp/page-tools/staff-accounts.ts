import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { staffHoldingsSchema } from "../../settings/staff/handover";
import { staffOptionSchema } from "../../settings/staff/replies";
import { changeStaffEmailSchema } from "../../settings/staff/requests";
import { readPage, readPageOf, recordId } from "../paging";

/** One staff member's account. What they hold is read before handing it over, so it comes with that. */
export const staffAccountReads = {
  get_staff_work: "staff:write",
} as const satisfies Record<string, AccessScope>;
export const staffAccountChanges = {
  resend_staff_invitation: "staff:write",
  cancel_staff_invitation: "staff:write",
  change_staff_email: "staff:write",
  withdraw_staff_email_change: "staff:write",
} as const satisfies Record<string, AccessScope>;

const target = z.strictObject({ id: recordId });

export const staffWorkInput = target.extend({
  handOverToId: recordId
    .optional()
    .describe("Who would take over, to see what would move to them and which meetings clash."),
  page: readPage.describe("Page of the people who could take over."),
});
export const staffWorkOutput = z.strictObject({
  areas: staffHoldingsSchema.shape.areas,
  successors: readPageOf(staffOptionSchema),
});

export const staffAccountChangeInputs = {
  resend_staff_invitation: target,
  cancel_staff_invitation: target,
  change_staff_email: target.extend(changeStaffEmailSchema.shape),
  withdraw_staff_email_change: target,
} satisfies Record<keyof typeof staffAccountChanges, z.ZodObject>;
