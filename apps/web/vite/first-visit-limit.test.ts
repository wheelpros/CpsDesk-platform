import { gzipSync } from "node:zlib";
import type { Rollup } from "vite";
import { expect, it } from "vitest";
import { firstVisitBytes } from "./first-visit-limit";

const chunk = (code: string, more: Partial<Rollup.OutputChunk> = {}) =>
  ({
    type: "chunk",
    code,
    imports: [],
    isEntry: false,
    facadeModuleId: null,
    ...more,
  }) as unknown as Rollup.OutputChunk;
const bytes = (...codes: string[]) => codes.reduce((sum, code) => sum + gzipSync(code).length, 0);

const files: Rollup.OutputBundle = {
  "index.js": chunk("the app", { isEntry: true, imports: ["shared.js"] }),
  "shared.js": chunk("used by both", { imports: ["index.js"] }),
  "sign-in.js": chunk("Log In", {
    imports: ["shared.js", "field.js"],
    facadeModuleId: "D:\\web\\src\\features\\auth\\sign-in\\sign-in-page.tsx",
  }),
  "field.js": chunk("a field"),
  "projects.js": chunk("another page", { imports: ["shared.js"] }),
  "it.js": chunk("ciao", { facadeModuleId: "/web/src/locales/it/index.ts" }),
  "ar.js": chunk("a much longer language file", { facadeModuleId: "/web/src/locales/ar/index.ts" }),
};

it("counts the app, Log In and the biggest language, each file once", () => {
  expect(firstVisitBytes(files)).toBe(
    bytes("the app", "used by both", "Log In", "a field", "a much longer language file"),
  );
});

it("refuses to measure a build where Log In can't be found", () => {
  expect(() => firstVisitBytes({ "index.js": files["index.js"]! })).toThrow(/no Log In page/);
});
