import type { DemoInvitation } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en/demo.json";
import { ApiRequestError } from "@/shared/lib/api";
import { demoApi } from "../demo-api";
import { OpenDemoPage } from "./open-demo-page";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  useParams: () => ({ code: "a-code" }),
}));
vi.mock("@/features/auth/layout/welcome-layout", () => ({
  WelcomeLayout: ({ title, children }: { title: string; children?: ReactNode }) => (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  ),
}));

const PREPARING: DemoInvitation = {
  state: "preparing",
  visitorName: "Lina Haddad",
  company: "Haddad Studio",
  days: 7,
  endsAt: null,
  contactUrl: "https://cpsdesk.com/contact/",
};
const NEXT_CHECK_MS = 5_000;

describe("a visitor's welcome page while their demo is being made", () => {
  let root: Root;
  let page: HTMLElement;
  const look = vi.spyOn(demoApi, "look");
  const button = () => page.querySelector("button");
  const nextCheck = () => act(() => vi.advanceTimersByTimeAsync(NEXT_CHECK_MS));

  beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.useFakeTimers();
    look.mockReset().mockResolvedValueOnce(PREPARING);
    page = document.createElement("div");
    root = createRoot(page);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <OpenDemoPage />
        </QueryClientProvider>,
      ),
    );
    await act(() => vi.advanceTimersByTimeAsync(1));
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("stays when one check doesn't get through, and opens up when the next one does", async () => {
    look.mockRejectedValueOnce(new ApiRequestError(503, "unavailable", "Try later"));
    look.mockResolvedValueOnce({ ...PREPARING, state: "ready" });
    expect(button()?.disabled).toBe(true);

    await nextCheck();
    expect(look).toHaveBeenCalledTimes(2);
    expect(page.querySelector("h1")?.textContent).toBe(en.demo.welcome.title);
    expect(page.querySelectorAll("li")).toHaveLength(3);

    await nextCheck();
    expect(button()?.disabled).toBe(false);
  });

  it("gives way when the link stops working", async () => {
    look.mockRejectedValueOnce(new ApiRequestError(404, "not_found", "Not found"));
    await nextCheck();
    expect(page.querySelector("h1")?.textContent).toBe(en.demo.welcome.notFound);
    expect(button()).toBeNull();
  });
});
