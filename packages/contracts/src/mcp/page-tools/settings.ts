import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { LOGO_VARIANTS, setBrandColorSchema } from "../../settings/branding/requests";
import { updateCompanyDetailsSchema } from "../../settings/company/requests";
import { departmentSchema } from "../../settings/departments/replies";
import {
  departmentNameSchema,
  setDepartmentArchivedSchema,
} from "../../settings/departments/requests";
import { staffMemberSchema } from "../../settings/staff/replies";
import { staffStatusSchema } from "../../settings/staff/requests";
import { setTimeZoneSchema } from "../../settings/time-zone/requests";
import { readPage, readPageOf, recordId } from "../paging";

export const settingsReads = {
  list_staff: "staff:read",
  list_departments: "settings:read",
} as const satisfies Record<string, AccessScope>;
export const settingsChanges = {
  resend_staff_invitation: "staff:write",
  update_company_details: "company:write",
  set_time_zone: "company:write",
  set_brand_color: "company:write",
  remove_logo: "company:write",
  save_department: "company:write",
  set_department_archived: "company:write",
} as const satisfies Record<string, AccessScope>;

export const staffListInput = z.strictObject({
  page: readPage,
  search: z.string().trim().max(150).optional(),
  role: staffMemberSchema.shape.role.optional(),
  departmentId: recordId.optional(),
  status: staffStatusSchema.optional(),
});
export const staffListOutput = readPageOf(
  staffMemberSchema.omit({
    version: true,
    pendingEmail: true,
    photoUrl: true,
    lastSignInAt: true,
    can: true,
  }),
);
export const departmentsInput = z.strictObject({ page: readPage });
export const departmentsOutput = readPageOf(departmentSchema);

const target = z.strictObject({ id: recordId });
export const settingsChangeInputs = {
  resend_staff_invitation: target,
  update_company_details: updateCompanyDetailsSchema.partial().strict(),
  set_time_zone: setTimeZoneSchema.strict(),
  set_brand_color: setBrandColorSchema.strict(),
  remove_logo: z.strictObject({ variant: z.enum(LOGO_VARIANTS) }),
  save_department: departmentNameSchema.extend({ id: recordId.optional() }).strict(),
  set_department_archived: target.extend(setDepartmentArchivedSchema.shape),
} satisfies Record<keyof typeof settingsChanges, z.ZodObject>;
