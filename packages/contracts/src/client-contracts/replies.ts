/* What the API answers about contracts. Each viewer gets only what they may know. */
import { z } from "zod";
import { localeSchema } from "../shared/locale";
import { pageOf } from "../shared/paging";
import {
  CLIENT_CONTRACT_STATUSES,
  CONTRACT_EVENTS,
  CONTRACT_SIDES,
  CONTRACT_SOURCES,
  CONTRACT_TYPES,
  SHOWN_CONTRACT_STATUSES,
} from "./limits";
import { contractPartySchema, contractTextSchema } from "./requests";

const countSchema = z.number().int().nonnegative();
const momentSchema = z.iso.datetime({ offset: true });
const namedSchema = z.object({ id: z.uuid(), name: z.string() });
const versionSchema = z.number().int().positive();

export const contractSourceSchema = z.enum(CONTRACT_SOURCES);
export type ContractSource = z.infer<typeof contractSourceSchema>;
export const contractTypeSchema = z.enum(CONTRACT_TYPES);
export type ContractType = z.infer<typeof contractTypeSchema>;
export const contractStatusSchema = z.enum(SHOWN_CONTRACT_STATUSES);
export type ContractStatus = z.infer<typeof contractStatusSchema>;
export const contractSideSchema = z.enum(CONTRACT_SIDES);
export type ContractSide = z.infer<typeof contractSideSchema>;

/** What the viewer may do with a contract; the API checks it again on every request. */
const contractActionsSchema = z.object({
  edit: z.boolean(),
  sign: z.boolean(),
  takeBack: z.boolean(),
  renew: z.boolean(),
  copy: z.boolean(),
  delete: z.boolean(),
});
export type ContractActions = z.infer<typeof contractActionsSchema>;

const cardFields = {
  id: z.uuid(),
  /** Such as CON-003, counted within the agency. */
  reference: z.string(),
  title: z.string(),
  type: contractTypeSchema,
  source: contractSourceSchema,
  /** The price as it was written, or empty. */
  price: z.string(),
  startsOn: z.iso.date().nullable(),
  endsOn: z.iso.date().nullable(),
  /** Signed, with its last day close. */
  endsSoon: z.boolean(),
  /** The sides that have signed. Paper was signed by both before it came here. */
  signedBy: z.array(contractSideSchema),
  /** Sent back with an action, so nobody signs a version they haven't seen. */
  version: versionSchema,
};

export const contractSummarySchema = z.object({
  ...cardFields,
  status: contractStatusSchema,
  client: namedSchema,
  can: contractActionsSchema,
});
export type ContractSummary = z.infer<typeof contractSummarySchema>;

/** The figures over the staff list, under the same search and filters, whatever status is chosen. */
const contractCountsSchema = z.object({
  waiting: countSchema,
  signed: countSchema,
  ending: countSchema,
  draft: countSchema,
});
export type ContractCounts = z.infer<typeof contractCountsSchema>;

export const contractPageSchema = pageOf(contractSummarySchema).extend({
  counts: contractCountsSchema,
});
export type ContractPage = z.infer<typeof contractPageSchema>;

export const contractSignatureSchema = z.object({
  side: contractSideSchema,
  name: z.string(),
  jobTitle: z.string(),
  signedAt: momentSchema,
});
export type ContractSignature = z.infer<typeof contractSignatureSchema>;

export const contractFileSchema = z.object({
  name: z.string(),
  sizeBytes: z.number().int().positive(),
  previewUrl: z.string(),
  downloadUrl: z.string(),
});
export type ContractFile = z.infer<typeof contractFileSchema>;

/** The document both sides read. */
const documentFields = {
  language: localeSchema,
  firstParty: contractPartySchema,
  secondParty: contractPartySchema,
  text: contractTextSchema,
  file: contractFileSchema.nullable(),
  signatures: z.array(contractSignatureSchema),
  message: z.string().nullable(),
  /** What the client asked to change, until it is sent again. */
  changesNote: z.string().nullable(),
};

export const contractEventSchema = z.object({
  kind: z.enum(CONTRACT_EVENTS),
  by: z.string(),
  at: momentSchema,
  note: z.string().nullable(),
});
export type ContractEvent = z.infer<typeof contractEventSchema>;

export const contractDetailSchema = contractSummarySchema.extend({
  ...documentFields,
  author: namedSchema,
  /** Who is asked to sign for each side. Null until it is sent, or when the person has left. */
  staffSigner: namedSchema.nullable(),
  clientSigner: namedSchema.nullable(),
  reminderDays: z.number().int().positive().nullable(),
  /** The client has had it at some point, so it can't move to another client. */
  released: z.boolean(),
  /** Newest first. */
  history: z.array(contractEventSchema),
});
export type ContractDetail = z.infer<typeof contractDetailSchema>;

export const contractClientsSchema = z.object({
  items: z.array(namedSchema.extend({ email: z.string().nullable() })),
});
export type ContractClients = z.infer<typeof contractClientsSchema>;

/** Both sides' details, as last written in a contract, or else from their profiles. */
export const contractPartiesSchema = z.object({
  client: namedSchema,
  firstParty: contractPartySchema,
  secondParty: contractPartySchema,
});
export type ContractParties = z.infer<typeof contractPartiesSchema>;

/** Who can be asked to sign for each side. */
export const contractSignersSchema = z.object({
  staff: z.array(namedSchema.extend({ jobTitle: z.string().nullable() })),
  /** The owner first. */
  client: z.array(namedSchema.extend({ jobTitle: z.string().nullable() })),
});
export type ContractSigners = z.infer<typeof contractSignersSchema>;

export const contractTemplateSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  type: contractTypeSchema,
  language: localeSchema,
  text: contractTextSchema,
  version: versionSchema,
});
export type ContractTemplate = z.infer<typeof contractTemplateSchema>;
export const contractTemplatesSchema = z.object({ items: z.array(contractTemplateSchema) });
export type ContractTemplates = z.infer<typeof contractTemplatesSchema>;

export const clientContractStatusSchema = z.enum(CLIENT_CONTRACT_STATUSES);
export type ClientContractStatus = z.infer<typeof clientContractStatusSchema>;

/** A contract as its client sees it. No author, reminder or history. */
export const myContractSummarySchema = z.object({
  ...cardFields,
  status: clientContractStatusSchema,
  /** Waiting for the signature of the person looking. */
  toSign: z.boolean(),
});
export type MyContractSummary = z.infer<typeof myContractSummarySchema>;

export const myContractPageSchema = pageOf(myContractSummarySchema).extend({
  /** Contracts waiting for the signature of the person looking. */
  toSign: countSchema,
});
export type MyContractPage = z.infer<typeof myContractPageSchema>;

export const myContractSchema = myContractSummarySchema.extend({
  ...documentFields,
  /** Null while the team works on the changes the client asked for. */
  text: contractTextSchema.nullable(),
  /** Who at the client is asked to sign. */
  signer: z.string().nullable(),
});
export type MyContract = z.infer<typeof myContractSchema>;
