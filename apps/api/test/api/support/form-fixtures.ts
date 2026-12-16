/* Shared helpers for the forms tests: building, answering and looking up. */
import { expect } from "vitest";
import type { ZodType } from "zod";
import {
  formDetailSchema,
  formPageSchema,
  myFormSchema,
  myFormPageSchema,
  type FormDetail,
  type FormQuestionInput,
} from "@cpsdesk/contracts";
import { clientStaff, withTenant } from "@cpsdesk/db";
import { multipartFile } from "./multipart";
import type { ProjectFixtures } from "./project-fixtures";
import { hostOf, originOf, type TestApp } from "./test-app";

export const question = (input: Partial<FormQuestionInput> = {}): FormQuestionInput => ({
  id: null,
  type: "text",
  prompt: "What do you sell?",
  required: true,
  options: [],
  single: false,
  ...input,
});

export const checklist = (options: string[], input: Partial<FormQuestionInput> = {}) =>
  question({ type: "checklist", prompt: "Where should it run?", options, ...input });

export const simple = (...questions: FormQuestionInput[]) => [{ title: null, questions }];

export function formBody(clientId: string, overrides: Record<string, unknown> = {}) {
  return {
    clientId,
    title: "Brand questionnaire",
    description: null,
    sections: simple(question()),
    ...overrides,
  };
}

/** What a saved form would be sent back as, for an edit. */
export function asInput(form: FormDetail, overrides: Record<string, unknown> = {}) {
  const { client, title, description, sections, version } = form;
  return { clientId: client.id, title, description, sections, version, ...overrides };
}

// Compare with the wire payload so schema parsing cannot silently discard extra fields.
function reply<T>(
  res: Awaited<ReturnType<ProjectFixtures["call"]>>,
  schema: ZodType<T>,
  status = 200,
) {
  expect(res.statusCode).toBe(status);
  const body: unknown = res.json();
  const parsed = schema.parse(body);
  expect(body).toStrictEqual(parsed);
  return parsed;
}

export function formFixtures(testApp: TestApp, f: ProjectFixtures) {
  const assign = (userId: string, clientAccountId: string) =>
    withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .insert(clientStaff)
        .values({ agencyId: f.acmeId, clientAccountId, userId })
        .onConflictDoNothing(),
    );

  const create = async (cookie: string, overrides: Record<string, unknown> = {}) => {
    const res = await f.call(cookie, "POST", "/api/forms", formBody(f.northwind, overrides));
    return reply(res, formDetailSchema, 201);
  };

  const detail = async (cookie: string, id: string) =>
    reply(await f.call(cookie, "GET", `/api/forms/${id}`), formDetailSchema);

  const list = async (cookie: string, query = "") =>
    reply(await f.call(cookie, "GET", `/api/forms${query}`), formPageSchema);

  const mine = async (cookie: string, id: string) =>
    reply(await f.call(cookie, "GET", `/api/me/forms/${id}`), myFormSchema);

  const myList = async (cookie: string, query = "") =>
    reply(await f.call(cookie, "GET", `/api/me/forms${query}`), myFormPageSchema);

  const submit = (cookie: string, form: { id: string; version: number }, answers: unknown[]) =>
    f.call(cookie, "POST", `/api/me/forms/${form.id}/submit`, { version: form.version, answers });

  const uploadFile = (
    cookie: string,
    formId: string,
    questionId: string,
    file: { name: string; content: Buffer },
  ) => {
    const { payload, contentType } = multipartFile("file", { ...file, type: "text/html" });
    return testApp.app.inject({
      method: "POST",
      url: `/api/me/forms/${formId}/questions/${questionId}/file`,
      payload,
      headers: {
        host: hostOf("acme"),
        origin: originOf("acme"),
        cookie,
        "content-type": contentType,
      },
    });
  };

  return { assign, create, detail, list, mine, myList, submit, uploadFile };
}
