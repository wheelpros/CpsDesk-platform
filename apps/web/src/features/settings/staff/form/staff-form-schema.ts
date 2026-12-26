import {
  ASSIGNABLE_STAFF_ROLES,
  STAFF_NAME_MAX_LENGTH,
  type StaffMember,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { workEmail } from "./work-email";

export const staffForm = z.object({
  name: z
    .string()
    .trim()
    .min(1, "settings.staff.form.nameRequired")
    .max(STAFF_NAME_MAX_LENGTH, "settings.tooLong"),
  /** Only asked when inviting; afterwards it has a window of its own. */
  email: z.string(),
  role: z.enum(ASSIGNABLE_STAFF_ROLES, "settings.staff.form.roleRequired"),
  departmentId: z.string().nullable(),
  reportsToId: z.string().nullable(),
});
export type StaffForm = z.infer<typeof staffForm>;

export const inviteForm = staffForm.extend({ email: workEmail });

/** A new person starts without a role: it decides what they can see, so it is chosen on purpose. */
export function staffFormValues(person: StaffMember | null): Partial<StaffForm> {
  return {
    name: person?.name ?? "",
    email: "",
    role: person && person.role !== "director" ? person.role : undefined,
    departmentId: person?.department?.id ?? null,
    reportsToId: person?.reportsTo?.id ?? null,
  };
}
