import { afterAll, beforeAll } from "vitest";
import { contractFixtures } from "../support/contract-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

interface ContractsTest {
  testApp: TestApp;
  f: ProjectFixtures;
  use: ReturnType<typeof contractFixtures>;
  director: string;
  /** Northwind's owner. */
  client: string;
}

/** One app for a file of contract tests, with the Director and a client signed in. */
export function contractsTest(): () => ContractsTest {
  let test: ContractsTest;

  beforeAll(async () => {
    const testApp = await startTestApp();
    const f = await projectFixtures(testApp);
    test = {
      testApp,
      f,
      use: contractFixtures(testApp, f),
      director: await signIn(testApp.app, "acme"),
      client: await signInAs(testApp.app, "client"),
    };
  }, 120_000);

  afterAll(async () => {
    await test?.f.close();
    await test?.testApp.close();
  });

  return () => test;
}
