import { DEMO_BUSINESS_TYPES } from "@cpsdesk/contracts";
import { BUSINESS_TYPES } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";

describe("the types of company a demo can show", () => {
  it("are the ones that have sample data", () => {
    expect(DEMO_BUSINESS_TYPES).toEqual(BUSINESS_TYPES);
  });
});
