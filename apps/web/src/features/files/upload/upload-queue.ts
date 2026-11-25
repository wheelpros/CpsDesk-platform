/** Runs the jobs a few at a time, in order, and settles once every one has. */
export async function runLimited(
  jobs: readonly (() => Promise<void>)[],
  limit: number,
): Promise<void> {
  const waiting = [...jobs];
  const worker = async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) await job();
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
}
