import { describe, expect, it } from "vitest";
import { acceptedSettings, methodsFor } from "../../../../src/core/auth/two-step/two-step-methods";
import type { TwoStepSettings } from "../../../../src/core/auth/two-step/two-step-settings.repository";

const client = { kind: "client", role: null } as const;
const staff = (role: "director" | "admin" | "super_admin" | "account_manager") =>
  ({ kind: "staff", role }) as const;
const by = (method: "app" | "email") => ({ method }) as TwoStepSettings;

describe("two-step methods by role", () => {
  it.each([client, staff("admin"), staff("super_admin"), staff("account_manager")])(
    "$kind $role may use the app or email, the app first",
    (person) => {
      expect(methodsFor(person)).toEqual(["app", "email"]);
      expect(acceptedSettings(person, by("email"))?.method).toBe("email");
      expect(acceptedSettings(person, by("app"))?.method).toBe("app");
    },
  );

  it("the Director may only use the app", () => {
    expect(methodsFor(staff("director"))).toEqual(["app"]);
    expect(acceptedSettings(staff("director"), by("email"))).toBeNull();
    expect(acceptedSettings(staff("director"), by("app"))?.method).toBe("app");
  });

  it("nothing set up is never accepted", () => {
    expect(acceptedSettings(client, null)).toBeNull();
  });
});
