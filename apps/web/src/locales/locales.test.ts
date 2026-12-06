import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import ar from "./ar";
import en from "./en";

type Tree = { [key: string]: string | Tree };

/** Keys with plural suffixes folded, since Arabic has more plural forms than English. */
function keysOf(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix + key.replace(/_(zero|one|two|few|many|other)$/, "");
    return typeof value === "string" ? [path] : keysOf(value, `${path}.`);
  });
}
const sortedKeys = (tree: Tree) => [...new Set(keysOf(tree))].sort();
const filesIn = (lang: string) =>
  readdirSync(join(__dirname, lang)).filter((file) => file.endsWith(".json"));
const read = (lang: string, file: string): Tree =>
  JSON.parse(readFileSync(join(__dirname, lang, file), "utf8"));

describe("locale files", () => {
  it("come in the same files for both languages", () => {
    expect(filesIn("ar")).toEqual(filesIn("en"));
  });

  it("define the same keys in Arabic and English, file by file", () => {
    for (const file of filesIn("en")) {
      expect(sortedKeys(read("ar", file)), file).toEqual(sortedKeys(read("en", file)));
    }
    expect(sortedKeys(ar)).toEqual(sortedKeys(en));
  });

  it("never define a key in two files", () => {
    const total = filesIn("en").reduce((sum, file) => sum + keysOf(read("en", file)).length, 0);
    expect(keysOf(en)).toHaveLength(total);
  });

  it("have no empty strings", () => {
    const empties = (tree: Tree): string[] =>
      Object.entries(tree).flatMap(([k, v]) =>
        typeof v === "string" ? (v.trim() ? [] : [k]) : empties(v),
      );
    expect([...empties(ar), ...empties(en)]).toEqual([]);
  });
});
