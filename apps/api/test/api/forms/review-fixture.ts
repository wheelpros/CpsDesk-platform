import { afterAll, beforeAll } from "vitest";
import type { FormDetail } from "@cpsdesk/contracts";
import { asInput, formFixtures } from "../support/form-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

export function reviewFixture() {
  let testApp: TestApp;
  let f: ProjectFixtures;
  let actors: Awaited<ReturnType<typeof prepare>>;

  async function prepare() {
    testApp = await startTestApp();
    f = await projectFixtures(testApp);
    const use = formFixtures(testApp, f);
    const director = await signIn(testApp.app, "acme");
    const client = await signInAs(testApp.app, "client");
    const reviewer = await f.staff("account_manager", "Rana Reviewer");
    const author = await f.staff("admin", "Adam Author");
    await use.assign(author.id, f.northwind);
    await use.assign(reviewer.id, f.northwind);

    const open = (cookie: string, id: string) => f.call(cookie, "GET", `/api/forms/${id}`);
    const save = (cookie: string, form: FormDetail, overrides = {}) =>
      f.call(cookie, "PUT", `/api/forms/${form.id}`, asInput(form, overrides));
    const act = (
      cookie: string,
      form: FormDetail,
      action: "approve" | "return" | "withdraw",
      extra = {},
    ) =>
      f.call(cookie, "POST", `/api/forms/${form.id}/${action}`, {
        version: form.version,
        ...extra,
      });
    const latest = (id: string) => use.detail(director, id);

    return { testApp, f, use, director, client, reviewer, author, open, save, act, latest };
  }

  beforeAll(async () => {
    actors = await prepare();
  }, 240_000);

  afterAll(async () => {
    await f?.close();
    await testApp?.close();
  });

  return () => actors;
}
