import type { ApprovalState } from "@cpsdesk/contracts";
import { mayAnswer, type RoundRow } from "../approvals/approval-round";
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

/**
 * Saving a post names its client, so whoever can't reach that client can't
 * save: it takes clients.view_all or a place on the client's team.
 */
const reachesClient = (
  viewer: Pick<StaffViewer, "holds">,
  post: Pick<PostFacts, "clientAccountId" | "isOnClientTeam">,
) => !post.clientAccountId || post.isOnClientTeam || viewer.holds.has("clients.view_all");

/** Drafts: whoever is on them, and holders of content.edit. Once scheduled or live, only publishers. */
export function canEditPost(
  viewer: StaffViewer,
  post: Pick<PostFacts, "status" | "isOnPost" | "clientAccountId" | "isOnClientTeam">,
): boolean {
  if (!reachesClient(viewer, post)) return false;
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

/** While their company's post waits for an answer; see mayAnswer for who gives it. */
export function canAnswer(
  viewer: ClientViewer,
  post: { clientAccountId: string | null; approval: ApprovalState | null },
  rounds: readonly RoundRow[],
): boolean {
  if (post.clientAccountId !== viewer.clientAccountId || post.approval !== "pending") return false;
  return mayAnswer(viewer.id, rounds);
}

/**
 * Asking a client to approve their post, and taking that back. It needs
 * content.ask_approval, and then a publisher or someone on both the post and
 * the client's team.
 */
export function canAskApproval(
  viewer: Pick<StaffViewer, "holds">,
  post: Pick<PostFacts, "clientAccountId" | "isOnPost" | "isOnClientTeam">,
): boolean {
  if (!post.clientAccountId || !viewer.holds.has("content.ask_approval")) return false;
  return canPublish(viewer) || (post.isOnPost && post.isOnClientTeam);
}
