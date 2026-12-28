import type { ContentFileKind, StaffPost } from "@cpsdesk/contracts";

/** A post's files as saved, by the list they are in. */
export const savedPostFiles = (post?: StaffPost): Record<ContentFileKind, StaffPost["images"]> => ({
  image: post?.images ?? [],
  client: post?.clientFiles ?? [],
  team: post?.teamFiles ?? [],
  team_image: post?.teamImages ?? [],
});
