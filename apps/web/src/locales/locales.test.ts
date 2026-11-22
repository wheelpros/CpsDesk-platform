import { describe, expect, it } from "vitest";
import ar from "./ar.json";
import en from "./en.json";

type Tree = { [key: string]: string | Tree };

/** Keys with plural suffixes folded, since Arabic has more plural forms than English. */
function keysOf(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix + key.replace(/_(zero|one|two|few|many|other)$/, "");
    return typeof value === "string" ? [path] : keysOf(value, `${path}.`);
  });
}

describe("locale files", () => {
  it("define the same keys in Arabic and English", () => {
    expect([...new Set(keysOf(ar))].sort()).toEqual([...new Set(keysOf(en))].sort());
  });

  it("have no empty strings", () => {
    const empties = (tree: Tree): string[] =>
      Object.entries(tree).flatMap(([k, v]) =>
        typeof v === "string" ? (v.trim() ? [] : [k]) : empties(v),
      );
    expect([...empties(ar), ...empties(en)]).toEqual([]);
  });
});
