import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { personOptions } from "./filter-options";

const t = ((key: string) => key) as unknown as TFunction;
const person = (name: string, extra: object = {}) => ({
  id: name,
  name,
  kind: "staff" as const,
  role: "admin",
  company: null,
  removed: false,
  ...extra,
});

describe("the person filter", () => {
  it("lists staff, then clients, then people since removed, each by name", () => {
    const options = personOptions(
      [
        person("Zed", { removed: true }),
        person("Lina", { kind: "client", role: "client", company: "Nile Foods" }),
        person("Omar"),
        person("Amal"),
      ],
      t,
    );
    expect(options.map((o) => [o.label, o.hint])).toEqual([
      ["Amal", "roles.admin"],
      ["Omar", "roles.admin"],
      ["Lina", "Nile Foods"],
      ["Zed", "tracking.removed"],
    ]);
  });
});
