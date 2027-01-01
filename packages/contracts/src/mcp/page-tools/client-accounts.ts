import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { CLIENT_CONTRACT_FILTERS } from "../../client-contracts/limits";
import { myContractSchema, myContractSummarySchema } from "../../client-contracts/replies";
import { clientPostSchema } from "../../content/replies";
import { saveDraftSchema } from "../../forms/requests";
import { LIBRARY_KINDS } from "../../library/limits";
import { sharedFileSchema } from "../../library/replies";
import { cancelMeetingSchema, requestMeetingSchema } from "../../meetings/requests";
import { clientPhaseCardSchema, clientPhaseSchema } from "../../phases/replies";
import { updateMyCompanySchema } from "../../profile/requests";
import { APPROVAL_TEXT_MAX_LENGTH } from "../../shared/approvals";
import { readPage, readPageOf, recordId } from "../paging";
import { contractOutline, contractsInput } from "./client-contracts";

export const accountPageReads = {
  get_my_post: "my_content:read",
  list_my_project_phases: "my_projects:read",
  get_my_phase: "my_projects:read",
  list_my_files: "my_files:read",
  list_my_contracts: "my_contracts:read",
  get_my_contract: "my_contracts:read",
  read_my_contract_text: "my_contracts:read",
  my_help_center: "my_help_center:read",
  get_my_help_answer: "my_help_center:read",
} as const satisfies Record<string, AccessScope>;
export const accountPageChanges = {
  answer_post_approval: "my_approvals:write",
  answer_phase_approval: "my_approvals:write",
  update_my_meeting_request: "my_meeting_changes:write",
  withdraw_my_meeting_request: "my_meeting_changes:write",
  cancel_my_meeting: "my_meeting_changes:write",
  save_my_form_draft: "my_forms:write",
  update_my_company: "my_company:write",
} as const satisfies Record<string, AccessScope>;

const target = z.strictObject({ id: recordId });
const phaseTarget = target.extend({ projectId: recordId });

export const clientPostInput = target;
export const clientPostOutput = clientPostSchema.omit({ images: true, clientFiles: true });
export const clientPhasesInput = z.strictObject({ projectId: recordId, page: readPage });
export const clientPhasesOutput = readPageOf(clientPhaseCardSchema.omit({ coverUrl: true }));
export const clientPhaseInput = phaseTarget;
export const clientPhaseOutput = clientPhaseSchema.omit({
  cover: true,
  clientFiles: true,
  clientImages: true,
});
export const myFilesInput = z.strictObject({
  page: readPage,
  search: z.string().trim().max(150).optional(),
  kind: z.enum(LIBRARY_KINDS).optional(),
  status: z.literal("new").optional(),
});
/** Never the content of a file, nor a link to it. */
export const myFilesOutput = readPageOf(
  sharedFileSchema.omit({ preview: true, previewUrl: true, downloadUrl: true }).strip(),
);

export const myContractsInput = contractsInput
  .omit({ clientId: true })
  .extend({ status: z.enum(CLIENT_CONTRACT_FILTERS).optional() });
export const myContractsOutput = readPageOf(myContractSummarySchema);
export const myContractOutput = myContractSchema.omit({ text: true }).extend(contractOutline);

const answer = {
  answer: z.enum(["approved", "changes_requested"]),
  comment: z
    .string()
    .trim()
    .max(APPROVAL_TEXT_MAX_LENGTH)
    .nullable()
    .default(null)
    .describe("Required for changes_requested: what to change."),
};

const { reason } = cancelMeetingSchema.shape;
export const accountPageChangeInputs = {
  answer_post_approval: target.extend(answer),
  answer_phase_approval: phaseTarget.extend(answer),
  // Unwrapped, so that notes left out aren't read as notes to clear.
  update_my_meeting_request: target.extend({
    topic: requestMeetingSchema.shape.topic.optional(),
    notes: requestMeetingSchema.shape.notes.unwrap().optional(),
  }),
  withdraw_my_meeting_request: target.extend({ reason }),
  cancel_my_meeting: target.extend({ reason }),
  // Answers left out keep what the draft already holds.
  save_my_form_draft: saveDraftSchema.extend({ id: recordId }).strict(),
  update_my_company: updateMyCompanySchema.partial().strict(),
} satisfies Record<keyof typeof accountPageChanges, z.ZodObject>;
