import {
  connectionPolicy,
  disconnected,
  registrationStatus,
  savedConnectionPolicy,
  staffConnectionPage,
  type BulkDisconnect,
  type ConnectionPolicyUpdate,
  type StaffConnectionQuery,
} from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { ApiRequestError, request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";
import { toast } from "@/shared/ui/sonner";

const DIRECTOR = "/settings/connected-apps";

export const directorApi = {
  policy: () => request(connectionPolicy, DIRECTOR),
  save: (update: ConnectionPolicyUpdate) =>
    request(savedConnectionPolicy, DIRECTOR, send("PUT", update)),
  connections: (query: StaffConnectionQuery) =>
    request(staffConnectionPage, withParams(`${DIRECTOR}/connections`, { ...query })),
  disconnect: (id: string) => request(z.null(), `${DIRECTOR}/connections/${id}`, send("DELETE")),
  disconnectMany: (target: BulkDisconnect) =>
    request(disconnected, `${DIRECTOR}/disconnect`, send("POST", target)),
};

const DIRECTOR_KEY = ["settings", "connected-apps"] as const;
const CONNECTIONS_KEY = [...DIRECTOR_KEY, "connections"] as const;

export const policyQuery = queryOptions({
  queryKey: [...DIRECTOR_KEY, "policy"],
  queryFn: directorApi.policy,
});

export const registrationQuery = queryOptions({
  queryKey: [...DIRECTOR_KEY, "registration-status"],
  queryFn: () => request(registrationStatus, DIRECTOR + "/registration-status"),
  retry: false,
});

export const teamConnectionsQuery = (query: StaffConnectionQuery) =>
  queryOptions({
    queryKey: [...CONNECTIONS_KEY, query],
    queryFn: () => directorApi.connections(query),
    placeholderData: keepPreviousData,
  });

/** Every change moves counts, rows and the revision, so all of it is read again, also on failure. */
export function useDirectorChange<I, O>(
  change: (input: I) => Promise<O>,
  onDone: (out: O) => void,
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: onDone,
    // A toast, because the screen reloads with what someone else saved.
    onError: (error) => {
      if (error instanceof ApiRequestError && error.status === 409)
        toast.error(t("connectedApps.director.stale"));
    },
    onSettled: () => {
      // Clearing a filter must not bring back a disconnected row while the list refreshes.
      queryClient.removeQueries({ queryKey: CONNECTIONS_KEY, type: "inactive" });
      return queryClient.invalidateQueries({ queryKey: DIRECTOR_KEY });
    },
  });
}
