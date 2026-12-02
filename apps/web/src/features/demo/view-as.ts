import type { QueryClient } from "@tanstack/react-query";
import type { CurrentUser } from "@cpsdesk/contracts";
import { meQuery } from "@/features/auth/use-session";

/** The agency's branding stays: it is the same for every account. */
const KEPT = new Set<unknown>(["agency", meQuery.queryKey[0]]);

/**
 * After a demo switch: the app is now that person. Every other answer belonged to the
 * previous account, so it is reset, and what is on screen loads again as the new one.
 */
export async function viewAs(queryClient: QueryClient, user: CurrentUser): Promise<void> {
  queryClient.setQueryData(meQuery.queryKey, user);
  await queryClient.resetQueries({ predicate: (query) => !KEPT.has(query.queryKey[0]) });
}
