import type { ContentWorkStatus } from "./replies";

/** Work moves on or reopens, but never goes back to "to do". */
export function canSetContentStatus(part: { status: ContentWorkStatus }, next: ContentWorkStatus) {
  return next === part.status || next !== "todo";
}
