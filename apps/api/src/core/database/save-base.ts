/** What a save started from: the version it read, and the form it came from. */
export interface SaveBase {
  version: number;
  saveKey?: string;
}

/**
 * Whether someone else has saved since. A newer version left by the same form
 * is its own earlier try, whose reply never arrived: that one may go on.
 */
export function isStale(
  saved: { version: number; lastSaveKey: string | null },
  { version, saveKey }: SaveBase,
): boolean {
  if (saved.version === version) return false;
  return !saveKey || saved.lastSaveKey !== saveKey;
}
