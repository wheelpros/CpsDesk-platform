import { expect, it } from "vitest";
import { pilotConsent } from "../../../src/modules/connected-apps/grants/pilot-consent";

it("accepts only an explicit versioned identity approval", () => {
  const approval = { version: 1, approved: { whoami: [] } };
  expect(pilotConsent.parse(approval)).toEqual(approval);
  for (const invalid of [
    null,
    { version: 2, approved: approval.approved },
    { version: 1, approved: {} },
    { version: 1, approved: { whoami: ["clients.view_all"] } },
    { version: 1, approved: { whoami: [], search_clients: [] } },
  ]) {
    expect(pilotConsent.safeParse(invalid).success).toBe(false);
  }
});
