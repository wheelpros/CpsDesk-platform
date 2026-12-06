import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalDelayedJobs } from "../../../src/core/jobs/delayed-jobs";

afterEach(() => vi.useRealTimers());

describe("LocalDelayedJobs", () => {
  it("runs a job once after its delay, however often it was scheduled meanwhile", async () => {
    vi.useFakeTimers();
    const jobs = new LocalDelayedJobs();
    const handler = vi.fn(async () => undefined);
    jobs.handle("digest", handler);
    await jobs.schedule("digest", "a", { n: 1 }, 1_000);
    await jobs.schedule("digest", "a", { n: 2 }, 1_000);
    await vi.advanceTimersByTimeAsync(999);
    expect(handler).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(handler).toHaveBeenCalledExactlyOnceWith({ n: 1 });

    await jobs.schedule("digest", "a", { n: 3 }, 1_000);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(handler).toHaveBeenLastCalledWith({ n: 3 });
  });
});
