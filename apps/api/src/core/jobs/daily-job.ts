import type { DelayedJobs } from "./delayed-jobs";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The next run's id: one a day, so several API nodes still run it once. */
const runId = (at: number) => `day-${new Date(at).toISOString().slice(0, 10)}`;

/**
 * Runs something once a day. Each run schedules the next, and every API node
 * schedules today's when it starts, so the chain survives a restart.
 */
export async function runDaily(
  jobs: DelayedJobs,
  queue: string,
  work: () => Promise<void>,
): Promise<void> {
  const scheduleNext = (at: number) =>
    jobs.schedule(queue, runId(at), {}, Math.max(0, at - Date.now()));
  jobs.handle(queue, async () => {
    // Tomorrow's comes first, so a failed run doesn't end the chain.
    await scheduleNext(Date.now() + DAY_MS);
    await work();
  });
  await scheduleNext(Date.now());
}
