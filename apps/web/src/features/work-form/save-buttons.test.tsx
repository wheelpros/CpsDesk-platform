import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import type { Standing } from "./model/schedule";
import { FinishButtons } from "./save-buttons";

const labels = { publish: "Publish post", schedule: "Schedule post" };

/** The buttons' words, in order. */
function buttons(
  before: Standing,
  after: Standing,
  { isAsking = false, canPublish = true }: { isAsking?: boolean; canPublish?: boolean } = {},
) {
  const html = renderToStaticMarkup(
    <FinishButtons
      {...{ before, after, isAsking, canPublish, labels }}
      onSave={vi.fn()}
      pending={false}
    />,
  );
  return [...html.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map(([, words]) => words);
}

beforeAll(() => applyLocale("en"));

describe("the last step's buttons", () => {
  it("offers a draft, or publishing by the picked date", () => {
    expect(buttons("draft", "live")).toEqual(["Save draft", "Publish post"]);
    expect(buttons("draft", "scheduled")).toEqual(["Save draft", "Schedule post"]);
  });

  it("asks the client instead of publishing, never both in one save", () => {
    expect(buttons("draft", "live", { isAsking: true })).toEqual(["Save and ask"]);
  });

  it("only saves a draft for someone who can't publish", () => {
    expect(buttons("draft", "live", { canPublish: false })).toEqual(["Save draft"]);
  });

  it("offers to take back what is out, never a quiet draft", () => {
    expect(buttons("live", "live")).toEqual(["Unpublish", "Save changes"]);
    expect(buttons("scheduled", "scheduled")).toEqual(["Unpublish", "Save changes"]);
    expect(buttons("scheduled", "live")).toEqual(["Unpublish", "Publish post"]);
  });
});
