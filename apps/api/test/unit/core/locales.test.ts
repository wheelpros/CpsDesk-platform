import { LOCALES } from "@cpsdesk/contracts";
import { LOCALES as STORED_LOCALES } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";

describe("portal languages", () => {
  it("are the ones the database accepts", () => {
    expect([...STORED_LOCALES].sort()).toEqual([...LOCALES].sort());
  });
});
