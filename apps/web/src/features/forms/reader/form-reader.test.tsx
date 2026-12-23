import type { FormDetail } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formsApi } from "../forms-api";
import { FormReader } from "./form-reader";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  useNavigate: () => vi.fn(),
}));

const FORM = {
  id: "form",
  title: "Opening hours",
  description: null,
  client: { id: "client", name: "Blue Dune" },
  author: { id: "author", name: "Lina" },
  status: "review",
  version: 1,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  sections: [],
  reviewNote: null,
  can: {
    edit: true,
    review: true,
    withdraw: false,
    delete: false,
    sendAgain: false,
    readResponse: false,
    export: false,
  },
} as unknown as FormDetail;

const dialogs = () => document.querySelectorAll('[role="dialog"]');

describe("opening a form", () => {
  let root: Root;
  let arrive: (form: FormDetail) => void;

  beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.spyOn(formsApi, "get").mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    root = createRoot(document.createElement("div"));
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <FormReader id="form" onClose={vi.fn()} />
        </QueryClientProvider>,
      ),
    );
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps one pop-up on screen from loading to loaded", async () => {
    const [loading] = dialogs();
    expect(loading?.textContent).not.toContain("Opening hours");

    await act(async () => arrive(FORM));
    await vi.waitFor(() => expect(loading?.textContent).toContain("Opening hours"));
    expect([...dialogs()]).toEqual([loading]);
  });

  it("opens the note to the author on top of the form, not in its place", async () => {
    const [reader] = dialogs();
    await act(async () => arrive(FORM));
    await vi.waitFor(() => expect(reader?.querySelectorAll("footer button").length).toBe(2));

    await act(async () => reader!.querySelectorAll<HTMLElement>("footer button")[0]!.click());
    expect(dialogs()).toHaveLength(2);
    expect(reader?.isConnected).toBe(true);
  });
});
