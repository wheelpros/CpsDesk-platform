import { describe, expect, it } from "vitest";
import { TwoStepMethods } from "../../../../src/core/auth/two-step/two-step-methods";
import type { TwoStepSettings } from "../../../../src/core/auth/two-step/two-step-settings.repository";

const client = { kind: "client", role: null } as const;
const staff = (role: "director" | "admin" | "super_admin" | "account_manager") =>
  ({ kind: "staff", role }) as const;
const by = (method: "app" | "email") => ({ method }) as TwoStepSettings;

describe("two-step methods at an agency", () => {
  const methods = new TwoStepMethods({ SALES_DESK: false });

  it.each([client, staff("admin"), staff("super_admin"), staff("account_manager")])(
    "$kind $role may use the app or email, the app first",
    (person) => {
      expect(methods.choicesFor(person)).toEqual(["app", "email"]);
      expect(methods.accepted(person, by("email"))?.method).toBe("email");
      expect(methods.accepted(person, by("app"))?.method).toBe("app");
    },
  );

  it("the Director may only use the app", () => {
    expect(methods.choicesFor(staff("director"))).toEqual(["app"]);
    expect(methods.accepted(staff("director"), by("email"))).toBeNull();
    expect(methods.accepted(staff("director"), by("app"))?.method).toBe("app");
  });

  it("nothing set up is never accepted", () => {
    expect(methods.accepted(client, null)).toBeNull();
  });
});

describe("two-step methods at the sales desk", () => {
  const methods = new TwoStepMethods({ SALES_DESK: true });

  it.each([staff("director"), staff("admin")])("$role may only use email", (person) => {
    expect(methods.choicesFor(person)).toEqual(["email"]);
    expect(methods.accepted(person, by("email"))?.method).toBe("email");
    expect(methods.accepted(person, by("app"))).toBeNull();
  });
});
