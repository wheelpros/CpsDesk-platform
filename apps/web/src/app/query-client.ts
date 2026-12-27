import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ME, replaceSession } from "@/features/auth/session-cache";
import { demoAllowanceQuery } from "@/features/demo/demo-api";
import { AGENCY_KEY } from "@/shared/agency/agency-context";
import { ApiRequestError, isUnauthorized } from "@/shared/lib/api";

export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (isUnauthorized(error) && query.queryKey[0] !== ME[0]) replaceSession(client, null);
        if (isDemoOver(error)) void client.invalidateQueries({ queryKey: AGENCY_KEY, exact: true });
      },
    }),
    mutationCache: new MutationCache({
      onSettled: () => void client.invalidateQueries({ queryKey: demoAllowanceQuery.queryKey }),
      onError: (error) => {
        if (isDemoOver(error)) void client.invalidateQueries({ queryKey: AGENCY_KEY, exact: true });
      },
    }),
    defaultOptions: {
      queries: { retry: (count, error) => !(error instanceof ApiRequestError) && count < 2 },
    },
  });
  return client;
}

/** A visitor's demo ended while it was open: its address then has only that to say. */
const isDemoOver = (error: unknown) =>
  error instanceof ApiRequestError && error.code === "demo_ended";
