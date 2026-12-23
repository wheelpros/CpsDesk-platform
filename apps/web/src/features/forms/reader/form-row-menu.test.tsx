import type { FormActions, FormStatus } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { formsApi } from "../forms-api";
import { FormRowMenu } from "./form-row-menu";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  useNavigate: () => vi.fn(),
}));

const NOTHING: FormActions = {
  edit: false,
  review: false,
  withdraw: false,
  delete: false,
  sendAgain: false,
  readResponse: false,
};
const OWNS = { edit: true, withdraw: true, delete: true, sendAgain: true };
const ANSWERED = { sendAgain: true, readResponse: true };

describe("the three dots of a form in a list", () => {
  let root: Root;
  let container: HTMLElement;

  beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    await applyLocale("en");
    container = document.body.appendChild(document.createElement("div"));
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function openMenu(
    status: FormStatus,
    granted: Partial<FormActions>,
    phone = false,
    onOpen = vi.fn(),
  ) {
    vi.stubGlobal("matchMedia", () => ({
      matches: phone,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const form = {
      id: "form",
      title: "Opening hours",
      status,
      client: { id: "client", name: "Blue Dune" },
      version: 7,
      can: { ...NOTHING, ...granted },
    };
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <FormRowMenu form={form} onOpen={onOpen} />
        </QueryClientProvider>,
      ),
    );
    const trigger = container.querySelector("button")!;
    expect(trigger.getAttribute("aria-label")).toContain("Opening hours");
    await act(async () => {
      if (phone) trigger.click();
      else trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    const items = phone ? '[role="dialog"] :is(a, button)' : '[role="menuitem"]';
    return [...document.querySelectorAll<HTMLElement>(items)].filter((item) => item.textContent);
  }

  const CASES = [
    {
      who: "a reviewer, in review",
      status: "review",
      granted: { ...OWNS, review: true },
      shown: ["Review", "Edit", "Send again", "Withdraw", "Delete"],
    },
    {
      who: "its author, in review",
      status: "review",
      granted: OWNS,
      shown: ["Open", "Edit", "Send again", "Withdraw", "Delete"],
    },
    {
      who: "its author, returned",
      status: "returned",
      granted: OWNS,
      shown: ["Open", "Edit", "Send again", "Withdraw", "Delete"],
    },
    {
      who: "a reviewer without the client, with the client",
      status: "with_client",
      granted: { ...OWNS, edit: false },
      shown: ["Open", "Send again", "Withdraw", "Delete"],
    },
    {
      who: "the author or the Director, answered",
      status: "completed",
      granted: { ...ANSWERED, delete: true },
      shown: ["Open", "Export to Excel", "Send again", "Delete"],
    },
    {
      who: "another reviewer, answered",
      status: "completed",
      granted: ANSWERED,
      shown: ["Open", "Export to Excel", "Send again"],
    },
    {
      who: "its author, withdrawn",
      status: "withdrawn",
      granted: { sendAgain: true, delete: true },
      shown: ["Open", "Send again", "Delete"],
    },
    {
      who: "someone who only reads answers",
      status: "completed",
      granted: { readResponse: true },
      shown: ["Open", "Export to Excel"],
    },
  ] as const;

  it.each(CASES)("holds what $who may do", async ({ status, granted, shown }) => {
    const items = await openMenu(status, granted);
    expect(items.map((item) => item.textContent)).toEqual(shown);
  });

  it("holds the same on a phone, in a sheet", async () => {
    const { status, granted, shown } = CASES[0];
    const items = await openMenu(status, granted, true);
    expect(items.map((item) => item.textContent)).toEqual(shown);
  });

  it("opens the form", async () => {
    const onOpen = vi.fn();
    const [open] = await openMenu("review", OWNS, false, onOpen);
    await act(async () => open!.click());
    await vi.waitFor(() => expect(onOpen).toHaveBeenCalledOnce());
  });

  it("withdraws the version the list showed, once confirmed", async () => {
    const withdraw = vi.spyOn(formsApi, "withdraw").mockResolvedValue(null);
    const items = await openMenu("review", OWNS);
    await act(async () => items.find((item) => item.textContent === "Withdraw")!.click());
    const dialog = await vi.waitFor(() => {
      const found = document.querySelector('[role="alertdialog"]');
      expect(found?.textContent).toContain("Opening hours");
      return found!;
    });
    expect(withdraw).not.toHaveBeenCalled();
    await act(async () => [...dialog.querySelectorAll("button")].at(-1)!.click());
    expect(withdraw).toHaveBeenCalledWith("form", 7);
  });
});
