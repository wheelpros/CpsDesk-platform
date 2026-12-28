/** Who to tell they were added to a post or a phase: whoever wasn't on it before. */
export const newcomers = (before: readonly string[], after: readonly string[]): string[] =>
  after.filter((id) => !before.includes(id));
