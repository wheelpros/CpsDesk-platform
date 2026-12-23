import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AcceptInvitation,
  CurrentUser,
  SignIn,
  SignInReply,
  TwoStepNeeded,
} from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { useContext } from "react";
import { isUnauthorized } from "@/shared/lib/api";
import { authApi } from "@/features/auth/auth-api";
import { stopPushInThisBrowser } from "@/shared/push/browser-push";
import { ME, refreshSessionCache, replaceSession } from "./session-cache";
import { SignedInUserContext } from "./signed-in-user";

/** The signed-in person, or null when signed out. Route guards read the same cache entry. */
export const meQuery = queryOptions({
  queryKey: ME,
  queryFn: async ({ client, signal }): Promise<CurrentUser | null> => {
    const user = await authApi
      .me()
      .catch((error) => (isUnauthorized(error) ? null : Promise.reject(error)));
    if (!signal.aborted) refreshSessionCache(client, user);
    return user;
  },
  staleTime: 60_000,
});

/** The signed-in person: a user, null when signed out, undefined while loading. */
export function useCurrentUser(): { user: CurrentUser | null | undefined; isError: boolean } {
  const me = useQuery(meQuery);
  return { user: me.data, isError: me.isError };
}

/** The signed-in person, for parts of the app that only render under RequireSignIn. */
export function useSignedInUser(): CurrentUser {
  const user = useContext(SignedInUserContext);
  if (!user) throw new Error("useSignedInUser outside RequireSignIn");
  return user;
}

/** Whether the two-step page comes next. */
export const needsCode = (reply: SignInReply): reply is TwoStepNeeded => "twoStep" in reply;

/** Accepting an invitation signs the person in, like a password sign-in. */
export function useAcceptInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AcceptInvitation) => authApi.acceptInvitation(input),
    onSuccess: (reply) => !needsCode(reply) && replaceSession(queryClient, reply),
  });
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SignIn) => authApi.signIn(input),
    onSuccess: (reply) => !needsCode(reply) && replaceSession(queryClient, reply),
  });
}

/** Signs out and forgets every cached answer, so nothing of the session stays on screen. */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await stopPushInThisBrowser();
      return authApi.signOut();
    },
    onSettled: () => replaceSession(queryClient, null),
  });
}

/** Whether the signed-in person holds a permission. The API decides again on every request. */
export function useCan(): (permission: Permission) => boolean {
  const { user } = useCurrentUser();
  return (permission) => Boolean(user?.permissions.includes(permission));
}
