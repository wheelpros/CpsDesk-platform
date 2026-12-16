import { afterAll, beforeAll } from "vitest";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

export interface Meeting {
  id: string;
  topic: string;
  status: string;
  version: number;
  viewerState: string;
  actions: string[];
  attendee: { kind: string; id?: string; name: string };
  host: { id: string; name: string } | null;
}

export function meetingFixture() {
  let testApp: TestApp;
  let f: ProjectFixtures;
  let manager: string;
  let director: string;
  let admin: string;

  beforeAll(async () => {
    testApp = await startTestApp();
    f = await projectFixtures(testApp);
    manager = await signInAs(testApp.app, "account_manager");
    director = await signIn(testApp.app, "acme");
    admin = await signInAs(testApp.app, "admin");
  }, 120_000);

  afterAll(async () => {
    await f?.close();
    await testApp?.close();
  });

  const upcoming = async (cookie: string): Promise<Meeting[]> =>
    (await f.call(cookie, "GET", "/api/meetings/upcoming")).json().items;

  let day = 0;
  /** A fresh weekday morning in March 2027 for each booking, so tests don't clash. */
  const nextSlot = () => `2027-03-${String(1 + (day++ % 27)).padStart(2, "0")}T10:00:00+00:00`;

  const booking = (over: object = {}) => ({
    mode: "direct",
    attendee: { kind: "client", clientAccountId: f.northwind },
    topic: "Launch plan",
    notes: "",
    startsAt: nextSlot(),
    durationMinutes: 30,
    timeZone: "Europe/London",
    ...over,
  });

  return () => ({ testApp, f, manager, director, admin, upcoming, nextSlot, booking });
}
