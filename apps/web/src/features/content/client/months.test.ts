import type { ContentCard } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { groupByMonth } from "./months";

const card = (id: string, date: string | null, updatedAt = "2026-11-20T10:00:00Z") =>
  ({ id, date, updatedAt }) as ContentCard;

describe("groupByMonth", () => {
  it("groups by the publish month, or the last change without a date, keeping list order", () => {
    const groups = groupByMonth(
      [card("a", "2026-12-24"), card("b", "2026-12-01"), card("c", null), card("d", "2026-11-03")],
      "en",
    );
    expect(groups.map((group) => [group.key, group.posts.map((post) => post.id)])).toEqual([
      ["2026-12", ["a", "b"]],
      ["2026-11", ["c", "d"]],
    ]);
    expect(groups[0]!.label).toBe("December 2026");
  });
});
