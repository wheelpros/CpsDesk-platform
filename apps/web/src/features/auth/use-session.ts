import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CurrentUser, SignIn } from "@cpsdesk/contracts";
import { api, isUnauthorized } from "@/shared/lib/api";

const ME = ["me"] as const;

/** The signed-in person: a user, null when signed out, undefined while loading. */
export function useCurrentUser(): { user: CurrentUser | null | undefined; isError: boolean } {
  const me = useQuery({
    queryKey: ME,
    queryFn: () =>
      api.me().catch((error) => (isUnauthorized(error) ? null : Promise.reject(error))),
    staleTime: 60_000,
  });
  return { user: me.data, isError: me.isError };
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SignIn) => api.signIn(input),
    onSuccess: (user) => queryClient.setQueryData(ME, user),
  });
}

/** Signs out and forgets every cached answer, so nothing of the session stays on screen. */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.signOut,
    onSettled: () => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "agency" });
      queryClient.setQueryData(ME, null);
    },
  });
}
