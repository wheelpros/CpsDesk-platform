import { z } from "zod";
import { pageInput } from "../mcp/staff";
import { readPageOf, recordInput } from "../mcp/paging";
import { companyDetailsSchema } from "./company/replies";
import { rolePermissionsSchema, personPermissionsSchema } from "./permissions/replies";
export const settingsOutput = companyDetailsSchema
  .pick({ name: true, nameAr: true, legalName: true, websiteUrl: true, defaultLocale: true })
  .extend({ timeZone: z.string() });
export const permissionInput = pageInput.extend({ personId: recordInput.shape.id.optional() });
export const permissionOutput = readPageOf(
  z.union([rolePermissionsSchema.shape.rows.element, personPermissionsSchema.shape.rows.element]),
);
