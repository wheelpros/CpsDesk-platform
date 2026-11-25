/** Drizzle wraps driver errors; the Postgres message is on cause. */
export async function postgresError(work: Promise<unknown>): Promise<string> {
  const error = await work.then(
    () => null,
    (e: Error) => e,
  );
  if (!error) throw new Error("expected the query to fail");
  return String((error.cause as Error | undefined)?.message ?? error.message);
}
