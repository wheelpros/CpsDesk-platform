/* Shared helpers for the contracts tests: writing, sending, signing and looking up. */
import {
  contractDetailSchema,
  contractPageSchema,
  myContractPageSchema,
  myContractSchema,
  sectionsIn,
  CONTRACT_SECTIONS,
  isRequiredField,
  type ContractDetail,
  type ContractDraft,
  type ContractText,
  type UploadContract,
} from "@cpsdesk/contracts";
import { clientStaff, withTenant } from "@cpsdesk/db";
import { PDF } from "./library-fixtures";
import { multipartFile } from "./multipart";
import type { ProjectFixtures } from "./project-fixtures";
import { replyOf } from "./reply";
import { hostOf, originOf, type TestApp } from "./test-app";

const party = (name: string) => ({
  name,
  legalStatus: "",
  registration: "",
  address: "",
  email: "",
  phone: "",
});

/** Something in every field a contract can't be sent without. */
export const wording = (overrides: Partial<ContractText> = {}): ContractText => ({
  fields: Object.fromEntries(
    sectionsIn([]).flatMap((section) =>
      CONTRACT_SECTIONS[section].fields
        .filter((field) => isRequiredField(section, field))
        .map((field) => [field, `About ${field}`]),
    ),
  ),
  sections: [],
  own: [],
  ...overrides,
});

export const contractBody = (
  clientId: string,
  overrides: Partial<ContractDraft> = {},
): ContractDraft => ({
  clientId,
  title: "Website relaunch",
  type: "project",
  language: "en",
  startsOn: "2027-01-01",
  endsOn: "2027-12-31",
  firstParty: party("Acme Studio"),
  secondParty: party("Northwind Trading"),
  text: wording(),
  ...overrides,
});

/** What a saved contract would be sent back as, for an edit. */
export function asDraft(contract: ContractDetail, overrides: Partial<ContractDraft> = {}) {
  const { client, title, type, language, startsOn, endsOn, firstParty, secondParty } = contract;
  const { text, version } = contract;
  const about = { title, type, language, startsOn, endsOn, firstParty, secondParty, text };
  return { clientId: client.id, ...about, version, ...overrides };
}

export function contractFixtures(testApp: TestApp, f: ProjectFixtures) {
  const at = (id: string, action = "") => `/api/contracts/${id}${action && `/${action}`}`;

  const assign = (userId: string, clientAccountId = f.northwind) =>
    withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.insert(clientStaff).values({ agencyId: f.acmeId, clientAccountId, userId }),
    );

  const create = async (cookie: string, overrides: Partial<ContractDraft> = {}) => {
    const body = contractBody(f.northwind, overrides);
    return replyOf(await f.call(cookie, "POST", "/api/contracts", body), contractDetailSchema, 201);
  };

  const detail = async (cookie: string, id: string) =>
    replyOf(await f.call(cookie, "GET", at(id)), contractDetailSchema);

  const list = async (cookie: string, query = "") =>
    replyOf(await f.call(cookie, "GET", `/api/contracts${query}`), contractPageSchema);

  const mine = async (cookie: string, id: string) =>
    replyOf(await f.call(cookie, "GET", `/api/me/contracts/${id}`), myContractSchema);

  const myList = async (cookie: string, query = "") =>
    replyOf(await f.call(cookie, "GET", `/api/me/contracts${query}`), myContractPageSchema);

  /** The people who can sign for each side, by the names the form would offer. */
  const signers = async (cookie: string, id: string) =>
    (await f.call(cookie, "GET", at(id, "signers"))).json() as {
      staff: { id: string; name: string }[];
      client: { id: string; name: string }[];
    };

  const trySend = async (
    cookie: string,
    contract: { id: string; version: number },
    overrides: Record<string, unknown> = {},
  ) => {
    const { staff, client } = await signers(cookie, contract.id);
    return f.call(cookie, "POST", at(contract.id, "send"), {
      version: contract.version,
      staffSignerId: staff[0]?.id,
      clientSignerId: client[0]?.id,
      message: null,
      reminderDays: 30,
      jobTitle: "Director",
      ...overrides,
    });
  };

  const send = async (...sent: Parameters<typeof trySend>) =>
    replyOf(await trySend(...sent), contractDetailSchema);

  const sign = (
    cookie: string,
    side: "agency" | "client",
    contract: { id: string; version: number },
  ) =>
    f.call(
      cookie,
      "POST",
      side === "agency" ? at(contract.id, "sign") : `/api/me/contracts/${contract.id}/sign`,
      { version: contract.version, fullName: "Sam Signer", jobTitle: "Owner", agreed: true },
    );

  const sendPdf = (
    cookie: string,
    url: string,
    options: object,
    file: { name?: string; content?: Buffer } = {},
  ) => {
    const { payload, contentType } = multipartFile(
      "file",
      { name: file.name ?? "agreement.pdf", type: "text/html", content: file.content ?? PDF },
      { options: JSON.stringify(options) },
    );
    const origin = { host: hostOf("acme"), origin: originOf("acme") };
    const headers = { ...origin, cookie, "content-type": contentType };
    return testApp.app.inject({ method: "POST", url, payload, headers });
  };

  const uploadOptions = (overrides: Partial<UploadContract> = {}): UploadContract => ({
    source: "pdf",
    clientId: f.northwind,
    title: "Signed offer",
    type: "service",
    language: "en",
    startsOn: "2027-01-01",
    endsOn: "2027-06-30",
    ...overrides,
  });

  const upload = async (cookie: string, overrides: Partial<UploadContract> = {}) =>
    replyOf(
      await sendPdf(cookie, "/api/contracts/upload", uploadOptions(overrides)),
      contractDetailSchema,
      201,
    );

  return {
    at,
    assign,
    create,
    detail,
    list,
    mine,
    myList,
    signers,
    trySend,
    send,
    sign,
    sendPdf,
    uploadOptions,
    upload,
  };
}
