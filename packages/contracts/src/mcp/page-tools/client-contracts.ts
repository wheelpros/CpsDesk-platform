import { z } from "zod";
import {
  CONTRACT_DEFAULT_REMINDER,
  CONTRACT_FILTERS,
  CONTRACT_OWN_SECTION_LIMIT,
  CONTRACT_SIDES,
  CONTRACT_TYPES,
} from "../../client-contracts/limits";
import {
  contractDetailSchema,
  contractEventSchema,
  contractFileSchema,
  contractPageSchema,
  contractSignersSchema,
  contractSummarySchema,
} from "../../client-contracts/replies";
import {
  contractDraftSchema,
  contractPartySchema,
  contractTextSchema,
  sendContractSchema,
} from "../../client-contracts/requests";
import { CONTRACT_FIELDS, CONTRACT_SECTION_KEYS } from "../../client-contracts/sections";
import type { AccessScope } from "../../connected-apps/access";
import { PAGE_SIZE } from "../../shared/paging";
import { readPage, readPageOf, recordId } from "../paging";

export const contractReads = {
  list_contracts: "contracts:read",
  get_contract: "contracts:read",
  read_contract_text: "contracts:read",
  list_contract_signers: "contracts:read",
} as const satisfies Record<string, AccessScope>;
/** Signing is not among them: only the person themselves signs, in the portal. */
export const contractChanges = {
  create_contract_draft: "contracts:write",
  update_contract: "contracts:write",
  send_contract: "contracts:write",
  take_back_contract: "contracts:write",
} as const satisfies Record<string, AccessScope>;

const target = z.strictObject({ id: recordId });

export const contractsInput = z.strictObject({
  page: readPage,
  search: z.string().trim().max(150).optional(),
  status: z.enum(CONTRACT_FILTERS).optional(),
  type: z.enum(CONTRACT_TYPES).optional(),
  clientId: recordId.optional(),
});
export const contractsOutput = readPageOf(contractSummarySchema).extend({
  counts: contractPageSchema.shape.counts,
});

/** What replaces the text and the PDF wherever an app reads about a contract. */
export const contractOutline = {
  sections: z.array(z.enum(CONTRACT_SECTION_KEYS)),
  /** Never its content, nor a link to it. */
  file: contractFileSchema.pick({ name: true, sizeBytes: true }).nullable(),
};
export const contractInput = target;
export const contractOutput = contractDetailSchema.omit({ text: true }).extend({
  ...contractOutline,
  /** What still has to be written before it can be sent. */
  missing: z.array(z.string()),
  history: z.array(contractEventSchema.omit({ note: true })).max(PAGE_SIZE),
});

export const contractTextInput = target.extend({ page: readPage });
/** In the order it is printed, as many parts at a time as fit in one reply. */
export const contractTextOutput = z.strictObject({
  items: z.array(
    z.strictObject({
      section: z.enum([...CONTRACT_SECTION_KEYS, "own"]),
      /** The title of a section the team wrote themselves. */
      part: z.string(),
      text: z.string(),
    }),
  ),
  page: z.number().int().positive(),
  pageCount: z.number().int().nonnegative(),
});

export const contractSignersInput = target.extend({
  side: z.enum(CONTRACT_SIDES),
  page: readPage,
});
export const contractSignersOutput = readPageOf(contractSignersSchema.shape.staff.element);

const { title, type, language, startsOn, endsOn } = contractDraftSchema.shape;
const { fields, sections, own } = contractTextSchema.shape;
const ownSection = own.element.omit({ id: true }).strict();
const party = contractPartySchema.partial().strict();
/** In the printed order. A summary is compared after storage, which keeps no order of its own. */
const wording = fields.transform((given): typeof given =>
  Object.fromEntries(
    CONTRACT_FIELDS.filter((field) => given[field] !== undefined).map((field) => [
      field,
      given[field],
    ]),
  ),
);

const written = {
  startsOn: startsOn.optional(),
  endsOn: endsOn.optional(),
  firstParty: party.optional().describe("Your agency. Only the lines given change."),
  secondParty: party.optional().describe("The client. Only the lines given change."),
  wording: wording.optional().describe("Text by part. An empty text clears the part."),
  sections: sections
    .optional()
    .describe("Every optional section it keeps. Writing a part of one adds it."),
  ownSections: z
    .array(ownSection)
    .max(CONTRACT_OWN_SECTION_LIMIT)
    .optional()
    .describe("Sections in your own words. They replace the ones there."),
};
const { message, reminderDays } = sendContractSchema.shape;
export const contractChangeInputs = {
  create_contract_draft: z.strictObject({
    clientId: recordId,
    title: title.min(1),
    type,
    language,
    ...written,
  }),
  // Only what is given changes, so a long contract can be written a part at a time.
  update_contract: target.extend({
    title: title.min(1).optional(),
    type: type.optional(),
    language: language.optional(),
    ...written,
  }),
  send_contract: target.extend({
    staffSignerId: recordId,
    clientSignerId: recordId,
    message: message.default(null),
    reminderDays: reminderDays
      .default(CONTRACT_DEFAULT_REMINDER)
      .describe("Days before the end to remind the team. Null for no reminder."),
  }),
  take_back_contract: target,
} satisfies Record<keyof typeof contractChanges, z.ZodObject>;
