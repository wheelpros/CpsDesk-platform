import type { ContentApproval } from "@cpsdesk/contracts";
import type { ClientViewer, StaffViewer } from "./content-viewer";

/*
 * Who may do what to a post, as the old portal decided it, with the audit's
 * fixes: edits to a scheduled or live post need content.publish (W-10), and
 * only a publisher makes a public post.
 */

export interface PostFacts {
  createdBy: string | null;
  clientAccountId: string | null;
  status: "draft" | "published";
  /** The viewer is the author or a teammate. */
  isOnPost: boolean;
  /** The viewer is on the client's team. */
  isOnClientTeam: boolean;
}

export const canPublish = (viewer: Pick<StaffViewer, "holds">) =>
  viewer.holds.has("content.publish");

export const canCreate = (viewer: Pick<StaffViewer, "holds">) =>
  viewer.holds.has("content.create") || canPublish(viewer);

/** Drafts: whoever is on them, and holders of content.edit. Once scheduled or live, only publishers. */
export function canEditPost(
  viewer: StaffViewer,
  post: Pick<PostFacts, "status" | "isOnPost">,
): boolean {
  if (canPublish(viewer)) return true;
  return post.status === "draft" && (viewer.holds.has("content.edit") || post.isOnPost);
}

/** Changing the team and deleting: publishers and the author. */
export function canManagePost(
  viewer: StaffViewer,
  post: Pick<PostFacts, "createdBy" | "status">,
): boolean {
  if (canPublish(viewer)) return true;
  return post.createdBy === viewer.id && post.status === "draft";
}

/** Only the person who was asked answers; an ask that names nobody is for anyone at the client. */
export function canAnswer(
  viewer: ClientViewer,
  post: { clientAccountId: string | null; approval: ContentApproval | null },
  open: { askedUserId: string | null } | undefined,
): boolean {
  if (post.clientAccountId !== viewer.clientAccountId || post.approval !== "pending") return false;
  return !open?.askedUserId || open.askedUserId === viewer.id;
}

/** Only a client's post goes for approval: asked by a publisher, or by someone on the post and the client's team. */
export function canAskApproval(viewer: StaffViewer, post: PostFacts): boolean {
  if (!post.clientAccountId) return false;
  return canPublish(viewer) || (post.isOnPost && post.isOnClientTeam);
}
