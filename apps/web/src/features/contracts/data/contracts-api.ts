import {
  contractClientsSchema,
  contractDetailSchema,
  contractPageSchema,
  contractPartiesSchema,
  contractSignersSchema,
  contractTemplateSchema,
  contractTemplatesSchema,
  myContractPageSchema,
  myContractSchema,
  type ContractDraft,
  type ContractsQuery,
  type ContractVersion,
  type CorrectContract,
  type DeleteContract,
  type MyContractsQuery,
  type RequestContractChanges,
  type SaveContractTemplate,
  type SendContract,
  type SignContract,
  type UpdateContract,
  type UpdateContractTemplate,
  type UploadContract,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";

const nothing = z.null();
const ROOT = "/contracts";
const contract = (id: string) => `${ROOT}/${encodeURIComponent(id)}`;
const mine = (id: string) => `/me/contracts/${encodeURIComponent(id)}`;
const template = (id: string) => `${ROOT}/templates/${encodeURIComponent(id)}`;

/** The options go first: the API reads them before the file. */
function upload(options: UploadContract | ContractVersion, file: File): RequestInit {
  const body = new FormData();
  body.append("options", JSON.stringify(options));
  body.append("file", file);
  return { method: "POST", body };
}

/** Contracts as staff. A change answers with the contract as it now stands. */
export const contractsApi = {
  page: (query: ContractsQuery) => request(contractPageSchema, withParams(ROOT, { ...query })),
  get: (id: string) => request(contractDetailSchema, contract(id)),
  create: (draft: ContractDraft) => request(contractDetailSchema, ROOT, send("POST", draft)),
  update: (id: string, input: UpdateContract) =>
    request(contractDetailSchema, contract(id), send("PUT", input)),
  correct: (id: string, input: CorrectContract) =>
    request(contractDetailSchema, `${contract(id)}/details`, send("PUT", input)),
  remove: (id: string, input: DeleteContract) =>
    request(nothing, contract(id), send("DELETE", input)),
  copy: (id: string) => request(contractDetailSchema, `${contract(id)}/copy`, send("POST")),
  renew: (id: string) => request(contractDetailSchema, `${contract(id)}/renew`, send("POST")),

  send: (id: string, input: SendContract) =>
    request(contractDetailSchema, `${contract(id)}/send`, send("POST", input)),
  takeBack: (id: string, input: ContractVersion) =>
    request(contractDetailSchema, `${contract(id)}/take-back`, send("POST", input)),
  sign: (id: string, input: SignContract) =>
    request(contractDetailSchema, `${contract(id)}/sign`, send("POST", input)),

  upload: (options: UploadContract, file: File) =>
    request(contractDetailSchema, `${ROOT}/upload`, upload(options, file)),
  replaceFile: (id: string, options: ContractVersion, file: File) =>
    request(contractDetailSchema, `${contract(id)}/file`, upload(options, file)),

  clients: (q: string) => request(contractClientsSchema, withParams(`${ROOT}/clients`, { q })),
  parties: (clientId: string) =>
    request(contractPartiesSchema, `${ROOT}/clients/${encodeURIComponent(clientId)}/parties`),
  signers: (id: string) => request(contractSignersSchema, `${contract(id)}/signers`),

  templates: () => request(contractTemplatesSchema, `${ROOT}/templates`),
  createTemplate: (input: SaveContractTemplate) =>
    request(contractTemplateSchema, `${ROOT}/templates`, send("POST", input)),
  updateTemplate: (id: string, input: UpdateContractTemplate) =>
    request(contractTemplateSchema, template(id), send("PUT", input)),
  removeTemplate: (id: string) =>
    request(nothing, template(id), send("DELETE", { confirm: "DELETE" })),
};

/** The client's own side. */
export const myContractsApi = {
  page: (query: MyContractsQuery) =>
    request(myContractPageSchema, withParams("/me/contracts", { ...query })),
  get: (id: string) => request(myContractSchema, mine(id)),
  sign: (id: string, input: SignContract) =>
    request(myContractSchema, `${mine(id)}/sign`, send("POST", input)),
  askChanges: (id: string, input: RequestContractChanges) =>
    request(myContractSchema, `${mine(id)}/changes`, send("POST", input)),
};
