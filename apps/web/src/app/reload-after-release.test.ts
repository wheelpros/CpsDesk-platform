import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { reloadAfterRelease, reloadIfOutdated } from "./reload-after-release";

const reload = vi.fn();
const addEventListener = vi.fn();

const pageOf = (entry: string) =>
  `<script type="module" crossorigin src="/assets/${entry}"></script>`;

/** What the site answers for its page. */
const serve = (page: () => Promise<Response>) => vi.stubGlobal("fetch", page);

beforeEach(() => {
  document.head.innerHTML = pageOf("index-old.js");
  vi.stubGlobal("window", { addEventListener, location: { reload } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.head.innerHTML = "";
  reload.mockReset();
  addEventListener.mockReset();
});

it("reloads a tab opened before the release when a part of the app is gone", async () => {
  serve(async () => new Response(pageOf("index-new.js")));
  reloadAfterRelease();
  const [event, onPartMissing] = addEventListener.mock.calls[0]!;
  expect(event).toBe("vite:preloadError");
  onPartMissing();
  await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());
});

it("stays put on the newest release", async () => {
  serve(async () => new Response(pageOf("index-old.js")));
  await reloadIfOutdated();
  expect(reload).not.toHaveBeenCalled();
});

it("stays put while the site is failing", async () => {
  serve(async () => new Response("Bad gateway", { status: 502 }));
  await reloadIfOutdated();
  expect(reload).not.toHaveBeenCalled();
});

it("stays put offline", async () => {
  serve(async () => {
    throw new TypeError("Failed to fetch");
  });
  await reloadIfOutdated();
  expect(reload).not.toHaveBeenCalled();
});
