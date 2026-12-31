/* What people send about the contracts between an agency and its clients. */
import { z } from "zod";
import { confirmDeleteSchema } from "../projects/requests";
import { optionalText } from "../shared/contact-fields";
import { localeSchema } from "../shared/locale";
import {
  CLIENT_CONTRACT_FILTERS,
  CONTRACT_CHANGES_MAX_LENGTH,
  CONTRACT_FILTERS,
  CONTRACT_LINE_MAX_LENGTH,
  CONTRACT_MESSAGE_MAX_LENGTH,
  CONTRACT_OWN_SECTION_LIMIT,
  CONTRACT_PARTY_ADDRESS_MAX_LENGTH,
  CONTRACT_PARTY_LINE_MAX_LENGTH,
  CONTRACT_REMINDERS,
  CONTRACT_SIGNER_NAME_MAX_LENGTH,
  CONTRACT_SORTS,
  CONTRACT_TEMPLATE_NAME_MAX_LENGTH,
  CONTRACT_TEXT_MAX_LENGTH,
  CONTRACT_TITLE_MAX_LENGTH,
  CONTRACT_TYPES,
} from "./limits";
import { CONTRACT_FIELDS, isOneLineField, OPTIONAL_CONTRACT_SECTIONS } from "./sections";

const search = z.string().trim().max(150).optional();
const listFields = {
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  q: search,
  type: z.enum(CONTRACT_TYPES).optional().catch(undefined),
  sort: z.enum(CONTRACT_SORTS).catch("newest"),
};

/** The staff list. A malformed filter is no filter. */
export const contractsQuerySchema = z.object({
  ...listFields,
  status: z.enum(CONTRACT_FILTERS).optional().catch(undefined),
  client: z.uuid().optional().catch(undefined),
});
export type ContractsQuery = z.infer<typeof contractsQuerySchema>;

/** The client's own list. */
export const myContractsQuerySchema = z.object({
  ...listFields,
  status: z.enum(CLIENT_CONTRACT_FILTERS).optional().catch(undefined),
});
export type MyContractsQuery = z.infer<typeof myContractsQuerySchema>;

/** Clients a contract can be made for, by name or by an email of theirs. */
export const contractClientsQuerySchema = z.object({ q: search });
export type ContractClientsQuery = z.infer<typeof contractClientsQuerySchema>;

const version = z.number().int().positive();
const line = (max: number) => z.string().trim().max(max);
const day = z.iso.date();

/** Printed as typed. An email or a number is not checked, as a draft is saved half written. */
export const contractPartySchema = z.object({
  name: line(CONTRACT_PARTY_LINE_MAX_LENGTH),
  legalStatus: line(CONTRACT_PARTY_LINE_MAX_LENGTH),
  registration: line(CONTRACT_PARTY_LINE_MAX_LENGTH),
  address: line(CONTRACT_PARTY_ADDRESS_MAX_LENGTH),
  email: line(CONTRACT_PARTY_LINE_MAX_LENGTH),
  phone: line(CONTRACT_PARTY_LINE_MAX_LENGTH),
});
export type ContractParty = z.infer<typeof contractPartySchema>;

const unique = <T>(values: T[]) => new Set(values).size === values.length;

/** The wording of a contract or a template, without who it is between. */
export const contractTextSchema = z.object({
  fields: z
    .partialRecord(z.enum(CONTRACT_FIELDS), line(CONTRACT_TEXT_MAX_LENGTH))
    .refine(
      (fields) =>
        CONTRACT_FIELDS.every(
          (field) =>
            !isOneLineField(field) || (fields[field]?.length ?? 0) <= CONTRACT_LINE_MAX_LENGTH,
        ),
      { message: `One line holds up to ${CONTRACT_LINE_MAX_LENGTH} characters` },
    ),
  sections: z
    .array(z.enum(OPTIONAL_CONTRACT_SECTIONS))
    .refine(unique, { message: "The same section is there twice" }),
  /** Sections the team wrote themselves, printed last before the signatures. */
  own: z
    .array(
      z.object({
        id: z.uuid(),
        title: line(CONTRACT_TITLE_MAX_LENGTH),
        text: line(CONTRACT_TEXT_MAX_LENGTH),
      }),
    )
    .max(CONTRACT_OWN_SECTION_LIMIT)
    .refine((own) => unique(own.map((section) => section.id)), {
      message: "The same section is there twice",
    }),
});
export type ContractText = z.infer<typeof contractTextSchema>;
export type OwnContractSection = ContractText["own"][number];

/** A draft as far as it is written. What is still missing only matters when it is sent. */
export const contractDraftSchema = z.object({
  clientId: z.uuid(),
  title: line(CONTRACT_TITLE_MAX_LENGTH),
  type: z.enum(CONTRACT_TYPES),
  /** What the contract is written in, whatever language the people reading it use. */
  language: localeSchema,
  startsOn: day.nullable(),
  endsOn: day.nullable(),
  firstParty: contractPartySchema,
  secondParty: contractPartySchema,
  text: contractTextSchema,
});
export type ContractDraft = z.infer<typeof contractDraftSchema>;

/** Names the version it was edited from, so nobody's change is overwritten unseen. */
export const updateContractSchema = contractDraftSchema.extend({ version });
export type UpdateContract = z.infer<typeof updateContractSchema>;

export const contractVersionSchema = z.object({ version });
export type ContractVersion = z.infer<typeof contractVersionSchema>;

export const sendContractSchema = z.object({
  version,
  staffSignerId: z.uuid(),
  clientSignerId: z.uuid(),
  message: optionalText(CONTRACT_MESSAGE_MAX_LENGTH),
  /** Null for no reminder. */
  reminderDays: z.literal(CONTRACT_REMINDERS).nullable(),
  /** Printed with the sender's signature, so needed when they are the one who signs. */
  jobTitle: line(CONTRACT_SIGNER_NAME_MAX_LENGTH),
});
export type SendContract = z.infer<typeof sendContractSchema>;

/** The typed name is the signature, so agreeing has to be said as well. */
export const signContractSchema = z.object({
  version,
  fullName: line(CONTRACT_SIGNER_NAME_MAX_LENGTH).min(1),
  jobTitle: line(CONTRACT_SIGNER_NAME_MAX_LENGTH).min(1),
  agreed: z.literal(true),
});
export type SignContract = z.infer<typeof signContractSchema>;

export const requestContractChangesSchema = z.object({
  version,
  note: line(CONTRACT_CHANGES_MAX_LENGTH).min(1),
});
export type RequestContractChanges = z.infer<typeof requestContractChangesSchema>;

export const deleteContractSchema = confirmDeleteSchema.extend({ version });
export type DeleteContract = z.infer<typeof deleteContractSchema>;

/** Complete from the start, as an uploaded PDF isn't written step by step. */
const about = {
  title: line(CONTRACT_TITLE_MAX_LENGTH).min(1),
  type: z.enum(CONTRACT_TYPES),
  startsOn: day,
  endsOn: day,
};
const endsLater = (value: { startsOn: string; endsOn: string }) => value.endsOn > value.startsOn;
const ENDS_TOO_SOON = { message: "The end comes after the start", path: ["endsOn"] };

/** Sent as JSON in the upload form's "options" field, before the PDF. */
export const uploadContractSchema = z
  .object({
    ...about,
    /** pdf: still to be signed, in the portal. paper: both sides have signed it. */
    source: z.enum(["pdf", "paper"]),
    clientId: z.uuid(),
    language: localeSchema,
  })
  .refine(endsLater, ENDS_TOO_SOON);
export type UploadContract = z.infer<typeof uploadContractSchema>;

/** What was typed about a contract signed on paper. Its PDF and its client stay as they are. */
export const correctContractSchema = z
  .object({ ...about, price: line(CONTRACT_LINE_MAX_LENGTH), version })
  .refine(endsLater, ENDS_TOO_SOON);
export type CorrectContract = z.infer<typeof correctContractSchema>;

export const saveContractTemplateSchema = z.object({
  name: line(CONTRACT_TEMPLATE_NAME_MAX_LENGTH).min(1),
  type: z.enum(CONTRACT_TYPES),
  language: localeSchema,
  text: contractTextSchema,
});
export type SaveContractTemplate = z.infer<typeof saveContractTemplateSchema>;

export const updateContractTemplateSchema = saveContractTemplateSchema.extend({ version });
export type UpdateContractTemplate = z.infer<typeof updateContractTemplateSchema>;
