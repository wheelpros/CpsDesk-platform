import { connectionPage, type ConnectionPage } from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { ApiRequestError, request, send } from "@/shared/lib/api";

const MINE = "/me/connected-apps";

export const connectionsApi = {
  mine: (page: number): Promise<ConnectionPage> => request(connectionPage, `${MINE}?page=${page}`),
  disconnect: (id: string) => request(z.null(), `${MINE}/${id}`, send("DELETE")),
};

/** Keyed by person, so switching accounts never shows the last person's rows. */
export const connectionsKey = (userId: string) => ["connected-apps", userId] as const;

export const myConnectionsQuery = (userId: string, page: number) =>
  queryOptions({
    queryKey: [...connectionsKey(userId), "mine", page],
    queryFn: () => connectionsApi.mine(page),
    placeholderData: keepPreviousData,
  });

/** Only the pilot's own site has these routes; everywhere else they don't exist. */
export const availabilityQuery = (userId: string) =>
  queryOptions({
    queryKey: ["connected-apps-available", userId],
    queryFn: () =>
      connectionsApi.mine(1).then(
        () => true,
        (error) => {
          if (error instanceof ApiRequestError && (error.status === 404 || error.status === 403))
            return false;
          throw error;
        },
      ),
    staleTime: Infinity,
    retry: false,
  });
