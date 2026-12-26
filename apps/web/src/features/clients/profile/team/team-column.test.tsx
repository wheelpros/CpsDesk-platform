import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { TeamColumn } from "./team-column";

const columnWith = (active: boolean) =>
  renderToStaticMarkup(
    <TeamColumn
      column={{
        role: "admin",
        members: [
          { id: "1", name: "Lina Admin", role: "admin", active, addedAt: "2026-12-01T09:00:00Z" },
        ],
        editable: false,
        single: false,
        candidates: [],
      }}
      onAdd={vi.fn()}
      onRemove={vi.fn()}
    />,
  );

afterAll(() => applyLocale("en"));

describe("a client's team column", () => {
  it.each(["en", "ar"] as const)("marks only a deactivated member, in %s", async (locale) => {
    await applyLocale(locale);
    const label = i18n.t("clientProfile.team.deactivated");
    expect(columnWith(false)).toContain(label);
    expect(columnWith(true)).not.toContain(label);
  });
});
