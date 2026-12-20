/** A record's team at one moment, and whether a member could open the record then. */
export interface TeamAccess {
  memberIds: readonly string[];
  opensFor: (userId: string) => boolean;
}

/** A draft post or phase opens for its author, and for the people on it once it is published. */
export const teamAccess = (
  record: { createdBy: string | null; status: "draft" | "published" },
  memberIds: readonly string[],
): TeamAccess => ({
  memberIds,
  opensFor: (userId) => record.status === "published" || record.createdBy === userId,
});

/**
 * Who to tell they were added: members who can open the record now and, if
 * they were on it before, couldn't then. A draft's team therefore hears about
 * it once it is published, and nobody gets a link to a page they can't open.
 */
export function newcomers(before: TeamAccess | null, after: TeamAccess): string[] {
  const knew = new Set(before?.memberIds.filter(before.opensFor));
  return after.memberIds.filter((id) => after.opensFor(id) && !knew.has(id));
}
