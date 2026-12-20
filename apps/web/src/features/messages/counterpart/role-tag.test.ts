import { expect, it } from "vitest";
import { roleOf } from "./role-tag";

it("uses membership for client roles and distinguishes detached history", () => {
  for (const clientRole of ["owner", "teammate", null] as const) {
    expect(roleOf({ role: "client", clientRole })).toBe(clientRole ?? "removed");
  }
  expect(roleOf({ role: "account_manager", clientRole: null })).toBe("account_manager");
  expect(roleOf({ role: "director", clientRole: null })).toBe("director");
});
