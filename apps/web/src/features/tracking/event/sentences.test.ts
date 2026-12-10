import { AUDIT_ACTION_KEYS } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import ar from "@/locales/ar";
import en from "@/locales/en";

type Tree = { [key: string]: string | Tree };

const sentenceOf = (tree: Tree, action: string) =>
  action
    .split(".")
    .reduce<string | Tree | undefined>(
      (node, key) => (typeof node === "object" ? node[key] : undefined),
      (tree.tracking as Tree).sentence,
    );

describe("tracking sentences", () => {
  it("tell every recorded action in both languages, naming who did it", () => {
    for (const tree of [en, ar] as unknown as Tree[]) {
      const missing = AUDIT_ACTION_KEYS.filter((action) => {
        const sentence = sentenceOf(tree, action);
        return typeof sentence !== "string" || !sentence.includes("<who>{{who}}</who>");
      });
      expect(missing).toEqual([]);
    }
  });
});
