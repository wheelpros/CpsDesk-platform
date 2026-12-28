import i18next from "i18next";
import { beforeAll, describe, expect, it } from "vitest";
import ar from "@/locales/ar/common.json";
import en from "@/locales/en/common.json";
import { isolate } from "@/shared/lib/bidi";
import { accountLabel, isSamplePerson, roleKeyOf } from "./role-name";

const i18n = i18next.createInstance();
const director = { id: "1", kind: "staff", role: "director", name: null } as const;
const client = { id: "2", kind: "client", role: null, name: null } as const;

beforeAll(async () => {
  await i18n.init({ resources: { en: { translation: en }, ar: { translation: ar } } });
});

describe("what a demo account is called", () => {
  it("is its role alone for sample people", () => {
    const t = i18n.getFixedT("en");
    expect(accountLabel(director, t)).toBe("Director");
    expect(accountLabel({ ...director, role: "account_manager" }, t)).toBe("Account Manager");
    expect(accountLabel(client, t)).toBe("Client");
  });

  it("adds the visitor's name to their own, kept apart from the text around it", () => {
    const visitor = { ...director, name: "Lina Haddad" };
    expect(accountLabel(visitor, i18n.getFixedT("en"))).toBe(
      `Director · ${isolate("Lina Haddad")}`,
    );
    expect(accountLabel(visitor, i18n.getFixedT("ar"))).toBe(`المدير · ${isolate("Lina Haddad")}`);
  });

  it("tells every role apart", () => {
    expect([director, client].map(roleKeyOf)).toEqual(["director", "client"]);
  });
});

describe("who goes by their role instead of a name", () => {
  const demoCopy = {
    endsAt: "2027-01-01T00:00:00.000Z",
    ended: false,
    contactUrl: "https://a.test",
  };

  it("is everyone on the main demo", () => {
    const mainDemo = { demo: true, demoCopy: null };
    expect([director, client].map((person) => isSamplePerson(person, mainDemo))).toEqual([
      true,
      true,
    ]);
  });

  it("is everyone but the visitor in a private demo", () => {
    const privateDemo = { demo: true, demoCopy };
    expect(isSamplePerson(director, privateDemo)).toBe(false);
    expect(isSamplePerson({ ...director, role: "admin" }, privateDemo)).toBe(true);
    expect(isSamplePerson(client, privateDemo)).toBe(true);
  });

  it("is nobody on a real portal", () => {
    expect(isSamplePerson(director, { demo: false, demoCopy: null })).toBe(false);
  });
});
