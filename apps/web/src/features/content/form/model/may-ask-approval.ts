import type { ContentOptions, StaffPost } from "@cpsdesk/contracts";

/** What the API said about asking the chosen client: for the saved post, or for one of the viewer's own. */
export function mayAskApproval(
  options: Pick<ContentOptions, "clients">,
  post: Pick<StaffPost, "client" | "can"> | undefined,
  clientId: string,
): boolean {
  if (!clientId) return false;
  if (post?.client?.id === clientId) return post.can.askApproval;
  return options.clients.some((client) => client.id === clientId && client.canAskApproval);
}
