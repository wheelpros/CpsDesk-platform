import type { FormSummary } from "@cpsdesk/contracts";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import type { CollectionView } from "@/shared/ui/view-switch";
import { StaffFormsList } from "./staff-forms-list";

const form = (id: string, status: FormSummary["status"]) =>
  ({
    id,
    title: `Form ${id}`,
    status,
    client: { id: "client", name: "Blue Dune" },
    author: { id: "author", name: "Lina" },
    since: "2026-12-01T10:00:00.000Z",
    questionCount: 1,
    firstQuestions: [{ type: "text", prompt: "First?" }],
  }) as unknown as FormSummary;

/** An order no status grouping would give. */
const FORMS = [
  form("a", "completed"),
  form("b", "review"),
  form("c", "with_client"),
  form("d", "review"),
];

describe("the staff forms list", () => {
  let root: Root;
  let container: HTMLElement;

  beforeEach(async () => {
    await applyLocale("en");
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    container = document.body.appendChild(document.createElement("div"));
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  const show = async (view: CollectionView, phone: boolean, onOpen = vi.fn()) => {
    vi.stubGlobal("matchMedia", () => ({
      matches: phone,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    await act(async () =>
      root.render(<StaffFormsList forms={FORMS} view={view} onOpen={onOpen} />),
    );
    return [...container.querySelectorAll("li, tbody tr")].map((item) => item.textContent ?? "");
  };

  it.each([
    ["cards", "grid", false],
    ["a table", "list", false],
    ["rows on a phone", "list", true],
  ] as const)(
    "shows %s in one list, in the given order, each with its status",
    async (...given) => {
      const [, view, phone] = given;
      const items = await show(view, phone);
      expect(items.map((text) => /Form [a-d]/.exec(text)?.[0])).toEqual([
        "Form a",
        "Form b",
        "Form c",
        "Form d",
      ]);
      const statuses = ["Answered", "In review", "With client", "In review"];
      items.forEach((text, i) => expect(text).toContain(statuses[i]));
      expect(container.querySelector("h2")).toBeNull();
      expect(container.querySelectorAll("table")).toHaveLength(view === "list" && !phone ? 1 : 0);
    },
  );

  it("opens a form from the table", async () => {
    const onOpen = vi.fn();
    await show("list", false, onOpen);
    await act(async () => container.querySelectorAll("button")[1]?.click());
    expect(onOpen).toHaveBeenCalledWith("b");
  });
});
