import { z } from "zod";
import { inviteClientSchema, updateClientDetailsSchema } from "../../clients/requests";
import { signUpRequestDetailSchema, signUpRequestSchema } from "../../clients/replies";
import type { AccessScope } from "../../connected-apps/access";
import { readPageOf, recordId } from "../paging";

export const clientReads = {
  list_sign_up_requests: "sign_ups:read",
  get_sign_up_request: "sign_ups:read",
} as const satisfies Record<string, AccessScope>;
export const clientChanges = {
  create_client: "clients:write",
  update_client: "clients:write",
  assign_client_staff: "clients:write",
  remove_client_staff: "clients:write",
  remove_client_person: "clients:write",
  approve_sign_up_request: "clients:write",
  reject_sign_up_request: "clients:write",
} as const satisfies Record<string, AccessScope>;

export const signUpRequestsOutput = readPageOf(signUpRequestSchema);
export const signUpRequestOutput = signUpRequestDetailSchema;

const target = z.strictObject({ id: recordId });
const staffOnClient = target.extend({ userId: recordId });
const details = updateClientDetailsSchema.shape;
export const clientChangeInputs = {
  create_client: inviteClientSchema.strict(),
  // Only what is given changes. The summary shows the details it replaces.
  update_client: target.extend({
    company: details.company.optional(),
    legalName: details.legalName,
    phone: details.phone.optional(),
    whatsapp: details.whatsapp.optional(),
    website: details.website.optional(),
    description: details.description.optional(),
  }),
  assign_client_staff: staffOnClient,
  remove_client_staff: staffOnClient,
  remove_client_person: target.extend({ personId: recordId }),
  approve_sign_up_request: target,
  reject_sign_up_request: target,
} satisfies Record<keyof typeof clientChanges, z.ZodObject>;
