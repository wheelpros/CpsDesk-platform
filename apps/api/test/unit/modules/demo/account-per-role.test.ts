import { describe, expect, it } from "vitest";
import { accountPerRole } from "../../../../src/modules/demo/accounts/account-per-role";

const person = (role: "director" | "super_admin" | "admin" | "account_manager", email: string) => ({
  kind: "staff" as const,
  role,
  email,
});
const client = (email: string) => ({ kind: "client" as const, role: null, email });
const emails = (people: { email: string }[]) =>
  accountPerRole(people as ReturnType<typeof client>[]).map(({ email }) => email);

describe("one demo account per role", () => {
  it("goes from the Director down to the client, whatever order they come in", () => {
    const people = [
      client("client@demo.test"),
      person("admin", "admin@demo.test"),
      person("account_manager", "manager@demo.test"),
      person("director", "director@demo.test"),
      person("super_admin", "super@demo.test"),
    ];
    expect(emails(people)).toEqual([
      "director@demo.test",
      "super@demo.test",
      "admin@demo.test",
      "manager@demo.test",
      "client@demo.test",
    ]);
  });

  it("takes the first of several, and the sample's main client over the others", () => {
    const people = [
      person("admin", "admin@demo.test"),
      person("admin", "later@demo.test"),
      client("falcon@demo.test"),
      client("client@demo.test"),
    ];
    expect(emails(people)).toEqual(["admin@demo.test", "client@demo.test"]);
  });

  it("falls back to the first client, and leaves out a role nobody holds", () => {
    expect(emails([client("falcon@demo.test"), client("oasis@demo.test")])).toEqual([
      "falcon@demo.test",
    ]);
  });
});
