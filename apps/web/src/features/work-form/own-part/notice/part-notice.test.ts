import { expect, it } from "vitest";
import { partNotice } from "./part-notice";

const open = { kind: "post", inputs: ["caption"], lock: null, isReopened: false } as const;

it.each([
  [{}, null],
  [{ isReopened: true }, "reopened"],
  [{ lock: "review" as const }, "review"],
  [{ lock: "published" as const }, "post"],
  [{ lock: "published" as const, kind: "phase" as const }, "phase"],
  [{ inputs: [], lock: "review" as const }, "none"],
])("says why the inputs are open or closed (%o)", (changes, notice) => {
  expect(partNotice({ ...open, ...changes })).toBe(notice);
});
