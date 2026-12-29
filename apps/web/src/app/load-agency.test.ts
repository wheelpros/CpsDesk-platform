import i18n from "i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { loadAgency, openAgency } from "./load-agency";

const replace = vi.fn();
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const notFound = () => reply(404, { error: { code: "not_found", message: "Not found" } });

/** Answers /api/agency and /api/agency/moved. */
const serve = (agency: () => Response, moved: () => Response) =>
  vi.stubGlobal("fetch", async (url: string) => (url.endsWith("/moved") ? moved() : agency()));

beforeEach(() =>
  vi.stubGlobal("window", {
    location: { pathname: "/accept-invitation", search: "?a=1", hash: "#token=x", replace },
  }),
);
afterEach(() => {
  vi.unstubAllGlobals();
  replace.mockReset();
});

it("opens the same page at the agency's new address", async () => {
  serve(notFound, () => reply(200, { origin: "https://new.cpsdesk.test" }));
  void loadAgency();
  await vi.waitFor(() =>
    expect(replace).toHaveBeenCalledWith("https://new.cpsdesk.test/accept-invitation?a=1#token=x"),
  );
});

it("stays put on a host that never was an agency's", async () => {
  serve(notFound, notFound);
  await expect(loadAgency()).rejects.toMatchObject({ status: 404 });
  expect(replace).not.toHaveBeenCalled();
});

it("doesn't go looking when the server failed", async () => {
  serve(
    () => reply(500, { error: { code: "internal", message: "Failed" } }),
    () => reply(200, { origin: "https://new.cpsdesk.test" }),
  );
  await expect(loadAgency()).rejects.toMatchObject({ status: 500 });
  expect(replace).not.toHaveBeenCalled();
});

const agency = {
  id: "7f9c2ba4-e88f-427d-a4ae-5d9a1c1f0b11",
  subdomain: "sales",
  name: "CpsDesk",
  nameAr: null,
  defaultLocale: "en",
  timeZone: "Europe/London",
  signInMethods: ["password"],
  brand: { color: null, logoUrl: null, logoDarkUrl: null },
  legalName: null,
  websiteUrl: null,
  support: { email: null, whatsapp: null },
  salesDesk: false,
  demo: false,
  signUpOpen: false,
  demoCopy: null,
};

it("opens in the visitor's language, or in the agency's when the portal doesn't speak it", async () => {
  serve(() => reply(200, { ...agency, defaultLocale: "ar" }), notFound);
  for (const [visitor, opened] of [
    ["de-AT", "de"],
    ["ja", "ar"],
  ]) {
    vi.stubGlobal("navigator", { languages: [visitor] });
    await openAgency();
    expect(i18n.language).toBe(opened);
  }
  vi.unstubAllGlobals();
  await applyLocale("en");
});

it("dresses the sales desk alone in the website's look", async () => {
  const { dataset } = document.documentElement;

  serve(() => reply(200, agency), notFound);
  expect((await loadAgency()).brand.color).toBeNull();
  expect(dataset.site).toBeUndefined();

  serve(() => reply(200, { ...agency, salesDesk: true }), notFound);
  expect((await loadAgency()).brand).toMatchObject({ color: "#27496e" });
  expect(dataset.site).toBe("sales");
  delete dataset.site;
});
