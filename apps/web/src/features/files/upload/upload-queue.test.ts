import { describe, expect, it } from "vitest";
import { runLimited } from "./upload-queue";

describe("runLimited", () => {
  it("runs every job, never more than the limit at once", async () => {
    let running = 0;
    let most = 0;
    const done: number[] = [];
    const jobs = Array.from({ length: 7 }, (_, index) => async () => {
      most = Math.max(most, ++running);
      await new Promise((resolve) => setTimeout(resolve, 2));
      running--;
      done.push(index);
    });
    await runLimited(jobs, 3);
    expect(most).toBe(3);
    expect(done.sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("is done at once with nothing to do", async () => {
    await expect(runLimited([], 3)).resolves.toBeUndefined();
  });
});
