import type { QueryClient } from "@tanstack/react-query";
import type { CurrentUser } from "@cpsdesk/contracts";
import { ME, privateQueries } from "@/features/auth/session-cache";

/**
 * After a demo switch: the app is now that person. Every other answer belonged to the
 * previous account, so it is reset, and what is on screen loads again as the new one.
 */
export async function viewAs(queryClient: QueryClient, user: CurrentUser): Promise<void> {
  void queryClient.cancelQueries({ queryKey: ME, exact: true });
  queryClient.setQueryData(ME, user);
  await queryClient.resetQueries(privateQueries);
}
