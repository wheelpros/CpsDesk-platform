import {
  ASSIGNABLE_STAFF_ROLES,
  STAFF_NAME_MAX_LENGTH,
  type StaffMember,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { emailField } from "@/features/auth/fields";

export const staffForm = z.object({
  name: z
    .string()
    .trim()
    .min(1, "settings.staff.form.nameRequired")
    .max(STAFF_NAME_MAX_LENGTH, "settings.tooLong"),
  /** Only asked when inviting; a person changes their own email from Profile. */
  email: z.union([emailField, z.literal("")]),
  role: z.enum(ASSIGNABLE_STAFF_ROLES),
  departmentId: z.string().nullable(),
  reportsToId: z.string().nullable(),
});
export type StaffForm = z.infer<typeof staffForm>;

export const inviteForm = staffForm.extend({ email: emailField });

export function staffFormValues(person: StaffMember | null): StaffForm {
  return {
    name: person?.name ?? "",
    email: "",
    role: person && person.role !== "director" ? person.role : "account_manager",
    departmentId: person?.department?.id ?? null,
    reportsToId: person?.reportsTo?.id ?? null,
  };
}
