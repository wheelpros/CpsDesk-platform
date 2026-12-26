/** Postgres refused a duplicate on a unique index. */
export const isUniqueViolation = (error: unknown) => hasCode(error, "23505");

/** Postgres refused to delete a row that others still point to. */
export const isForeignKeyViolation = (error: unknown) => hasCode(error, "23503");

/** The driver error may sit under a wrapper. */
function hasCode(error: unknown, code: string): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ((current as Error & { code?: string }).code === code) return true;
  }
  return false;
}
