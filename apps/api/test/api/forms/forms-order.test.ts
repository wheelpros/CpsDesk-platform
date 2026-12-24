import { beforeAll, describe, expect, it } from "vitest";
import { eq, forms, withTenant } from "@cpsdesk/db";
import { reviewFixture } from "./review-fixture";

const fixture = reviewFixture();
const DAY = 86_400_000;
const START = Date.parse("2026-01-01T09:00:00Z");

/** Made in this order, a day apart. Each has been in its status since the day given. */
const FORMS = [
  ["Mango", "completed", 20],
  ["apple", "review", 9],
  ["Pear", "returned", 3],
  ["Zucchini", "with_client", 8],
  ["Banana", "review", 2],
  ["Cherry", "completed", 25],
  ["quince", "with_client", 6],
  ["Olive", "review", 5],
  ["Fig", "returned", 7],
  ["grape", "with_client", 11],
  ["Date", "completed", 22],
  ["Lemon", "review", 12],
  ["Kiwi", "withdrawn", 1],
] as const;

describe("sorting the forms page", () => {
  beforeAll(async () => {
    const { f, use, director } = fixture();
    for (const [i, [name, status, since]] of FORMS.entries()) {
      const form = await use.create(director, { title: `${name} order` });
      await withTenant(f.owner.db, f.acmeId, (tx) =>
        tx
          .update(forms)
          .set({
            status,
            createdAt: new Date(START + i * DAY),
            statusSince: new Date(START + since * DAY),
          })
          .where(eq(forms.id, form.id)),
      );
    }
  });

  const pagesOf = async (sort: string, extra = "") => {
    const { use, director } = fixture();
    const read = (page: number) =>
      use.list(director, `?q=%20order&page=${page}&sort=${sort}${extra}`);
    const pages = await Promise.all([read(1), read(2)]);
    return pages.map(({ items }) => items.map((form) => form.title.replace(" order", "")));
  };

  const byStatus = [
    ["Banana", "Olive", "apple", "Lemon", "quince", "Zucchini", "grape", "Pear", "Fig", "Cherry"],
    ["Date", "Mango"],
  ];
  const made = FORMS.filter(([, status]) => status !== "withdrawn").map(([name]) => name);
  const paged = (names: string[]) => [names.slice(0, 10), names.slice(10)];

  it.each([
    ["review", byStatus],
    ["newest", paged([...made].reverse())],
    ["oldest", paged([...made])],
    ["title", paged([...made].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())))],
  ])("sorts the whole list by %s, across pages", async (sort, expected) => {
    expect(await pagesOf(sort)).toEqual(expected);
  });

  it("falls back to what needs a review for an order it doesn't know", async () => {
    expect(await pagesOf("loudest")).toEqual(byStatus);
  });

  it("sorts what a filter leaves, withdrawn forms only when asked for", async () => {
    expect(await pagesOf("newest", "&status=review")).toEqual([
      ["Lemon", "Olive", "Banana", "apple"],
      [],
    ]);
    expect(await pagesOf("title", "&status=withdrawn")).toEqual([["Kiwi"], []]);
  });
});
