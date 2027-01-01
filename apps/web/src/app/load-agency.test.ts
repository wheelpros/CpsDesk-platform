import { QueryClient, QueryObserver } from "@tanstack/react-query";
import i18n from "i18next";
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from "vitest";
import { reloadOnLanguageChange } from "@/features/demo/accounts/use-reload-on-language-change";
import { applyLocale } from "@/shared/i18n/i18n";
import { agencyQuery, loadAgency } from "./load-agency";

const replace = vi.fn();
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const nextTask = () => new Promise((resolve) => setTimeout(resolve));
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
    await new QueryClient().fetchQuery(agencyQuery);
    expect(i18n.language).toBe(opened);
  }
  vi.unstubAllGlobals();
  await applyLocale("en");
});

it("loads a demo once more, not again and again, when its visitor picks another language", async () => {
  const answer = vi.fn(async () => {
    await nextTask();
    return reply(200, { ...agency, demo: true });
  });
  vi.stubGlobal("fetch", answer);
  vi.stubGlobal("navigator", { languages: ["en"] });
  const client = new QueryClient();
  onTestFinished(new QueryObserver(client, agencyQuery).subscribe(() => undefined));
  await vi.waitFor(() => expect(client.getQueryData(agencyQuery.queryKey)).toBeDefined());

  onTestFinished(reloadOnLanguageChange(i18n, client));
  await applyLocale("ar");
  await vi.waitFor(() => expect(answer).toHaveBeenCalledTimes(2));
  for (let task = 0; task < 20; task++) await nextTask();
  expect(answer).toHaveBeenCalledTimes(2);
  expect(i18n.language).toBe("ar");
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
