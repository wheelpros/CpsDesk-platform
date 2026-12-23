import {
  clientFormPageSchema,
  formClientsSchema,
  formDetailSchema,
  formPageSchema,
  formResponseSchema,
  myFormPageSchema,
  myFormSchema,
  uploadedAnswerFileSchema,
  type ClientFormsQuery,
  type CreateForm,
  type FormsQuery,
  type MyFormsQuery,
  type SaveDraft,
  type SubmitForm,
  type UpdateForm,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const nothing = z.null();

/** Only what is set goes in the address. */
function withQuery(path: string, query: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(name, String(value));
  }
  return `${path}?${params}`;
}

/** Forms as staff see them. */
export const formsApi = {
  page: (query: FormsQuery) => request(formPageSchema, withQuery("/forms", query)),
  clients: () => request(formClientsSchema, "/forms/clients"),
  get: (id: string) => request(formDetailSchema, `/forms/${id}`),
  response: (id: string) => request(formResponseSchema, `/forms/${id}/response`),
  create: (input: CreateForm) => request(formDetailSchema, "/forms", send("POST", input)),
  update: (id: string, input: UpdateForm) =>
    request(formDetailSchema, `/forms/${id}`, send("PUT", input)),
  approve: (id: string, version: number) =>
    request(nothing, `/forms/${id}/approve`, send("POST", { version })),
  sendBack: (id: string, version: number, note: string) =>
    request(nothing, `/forms/${id}/return`, send("POST", { version, note })),
  withdraw: (id: string, version: number) =>
    request(nothing, `/forms/${id}/withdraw`, send("POST", { version })),
  delete: (id: string, version: number) =>
    request(nothing, `/forms/${id}`, send("DELETE", { version, confirm: "DELETE" })),
  exportUrl: (id: string) => `/api/forms/${id}/export`,
  ofClient: (clientId: string, query: ClientFormsQuery) =>
    request(clientFormPageSchema, withQuery(`/clients/${clientId}/forms`, query)),
};

/** Forms as the client who answers them sees them. */
export const myFormsApi = {
  page: (query: MyFormsQuery) => request(myFormPageSchema, withQuery("/me/forms", query)),
  get: (id: string) => request(myFormSchema, `/me/forms/${id}`),
  saveDraft: (id: string, input: SaveDraft) =>
    request(nothing, `/me/forms/${id}/draft`, send("PUT", input)),
  upload: (id: string, questionId: string, file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request(uploadedAnswerFileSchema, `/me/forms/${id}/questions/${questionId}/file`, {
      method: "POST",
      body,
    });
  },
  submit: (id: string, input: SubmitForm) =>
    request(nothing, `/me/forms/${id}/submit`, send("POST", input)),
};
