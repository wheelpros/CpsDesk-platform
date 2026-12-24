import { afterAll, beforeAll, expect, it } from "vitest";
import { teamFormDetail, type TeamFormDetail } from "@cpsdesk/contracts";
import { question, simple } from "../support/form-fixtures";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
let admin: string;
let manager: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  admin = await signInAs(testApp.app, "admin");
  manager = await signInAs(testApp.app, "account_manager");
}, 240_000);

afterAll(() => testApp?.close());

const pathOf = (form: { id: string }) => `/api/team-forms/${form.id}`;
const remove = (cookie: string, form: { id: string }, answered: number) =>
  call(cookie, "DELETE", pathOf(form), { answered, confirm: "DELETE" });
const open = async (cookie: string, form: { id: string }) =>
  teamFormDetail.parse((await call(cookie, "GET", pathOf(form))).json());

async function sentBy(cookie: string): Promise<TeamFormDetail> {
  const res = await call(cookie, "POST", "/api/team-forms", {
    title: "Weekly check-in",
    description: null,
    dueDate: null,
    audience: { everyone: true, roles: [], userIds: [] },
    sections: simple(question()),
  });
  expect(res.statusCode, res.body).toBe(201);
  return teamFormDetail.parse(res.json());
}

const answer = async (cookie: string, form: TeamFormDetail) => {
  const questionId = form.sections[0]!.questions[0]!.id;
  const answers = [{ questionId, value: { text: "Fine" } }];
  expect((await call(cookie, "POST", `${pathOf(form)}/submit`, { answers })).statusCode).toBe(204);
};

it("goes for good with its answers, for the Director", async () => {
  const form = await sentBy(director);
  expect(form.answeredBy).toEqual([]);
  await answer(admin, form);
  expect((await open(director, form)).answeredBy).toEqual(["Lina Admin"]);
  expect((await open(admin, form)).answeredBy).toBeNull();
  expect((await remove(admin, form, 1)).statusCode).toBe(404);

  expect((await remove(director, form, 1)).statusCode).toBe(204);
  expect((await call(director, "GET", pathOf(form))).statusCode).toBe(404);
  const notices = (await call(admin, "GET", "/api/notifications")).json().items;
  expect(notices.find((n: { target: { id: string } }) => n.target.id === form.id)).toMatchObject({
    gone: true,
  });
});

it("can be deleted by a sender who isn't the Director", async () => {
  const grant = (allowed: true | null) =>
    call(director, "PUT", "/api/settings/permissions/roles", {
      changes: [{ role: "admin", permission: "team_forms.send", allowed }],
    });
  await grant(true);
  const form = await sentBy(admin);
  await grant(null);
  expect((await remove(manager, form, 0)).statusCode).toBe(404);
  expect((await remove(admin, form, 0)).statusCode).toBe(204);
});

it("stops when someone answered after the person looked", async () => {
  const form = await sentBy(director);
  await answer(manager, form);
  const res = await remove(director, form, 0);
  expect(res.statusCode).toBe(409);
  expect(res.json().error.code).toBe("form_changed");
  expect((await open(director, form)).answeredBy).toHaveLength(1);
});
