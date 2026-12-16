import { QueryCache, QueryClient } from "@tanstack/react-query";
import { ME, replaceSession } from "@/features/auth/session-cache";
import { ApiRequestError, isUnauthorized } from "@/shared/lib/api";

export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (isUnauthorized(error) && query.queryKey[0] !== ME[0]) replaceSession(client, null);
      },
    }),
    defaultOptions: {
      queries: { retry: (count, error) => !(error instanceof ApiRequestError) && count < 2 },
    },
  });
  return client;
}
