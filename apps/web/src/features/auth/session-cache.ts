import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { CurrentUser } from "@cpsdesk/contracts";

export const ME = ["me"] as const;

// Host branding and sign-in slides are public. Keep the session observer mounted.
export const privateQueries = {
  predicate: ({ queryKey }: { queryKey: QueryKey }) =>
    queryKey[0] !== "agency" && queryKey[0] !== ME[0],
};

function sameAccess(previous: CurrentUser, current: CurrentUser): boolean {
  const permissions = new Set(previous.permissions);
  return (
    previous.id === current.id &&
    previous.kind === current.kind &&
    previous.role === current.role &&
    previous.ownsCompany === current.ownsCompany &&
    permissions.size === current.permissions.length &&
    current.permissions.every((permission) => permissions.has(permission))
  );
}

/** A session refresh can discover a sign-out, account switch or permission change. */
export function refreshSessionCache(client: QueryClient, user: CurrentUser | null) {
  const previous = client.getQueryData<CurrentUser | null>(ME);
  if (!user) client.removeQueries(privateQueries);
  else if (previous && !sameAccess(previous, user)) void client.resetQueries(privateQueries);
}

/** A late session response must not undo a sign-in, invitation or sign-out. */
export function replaceSession(client: QueryClient, user: CurrentUser | null) {
  void client.cancelQueries({ queryKey: ME, exact: true });
  client.removeQueries(privateQueries);
  client.setQueryData(ME, user);
}
