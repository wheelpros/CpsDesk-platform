import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadAgency } from "./load-agency";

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
