import { expect, it } from "vitest";
import { pageOf } from "./page-of";

it("shows ten at a time, and the last page when the one asked for is gone", () => {
  const list = Array.from({ length: 23 }, (_, index) => index);
  expect(pageOf(list, 1).rows).toHaveLength(10);
  expect(pageOf(list, 3).rows).toEqual([20, 21, 22]);
  expect(pageOf(list, 9)).toMatchObject({ page: 3 });
  expect(pageOf([], 2)).toEqual({ rows: [], page: 1 });
});
