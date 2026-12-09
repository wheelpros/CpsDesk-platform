import {
  pushKeySchema,
  type PushSubscriptionInput,
  type PushUnsubscribe,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const nothing = z.null();

/** This browser's push subscription, shared by Messages and Notifications. */
export const pushApi = {
  key: () => request(pushKeySchema, "/push/key"),
  subscribe: (input: PushSubscriptionInput) =>
    request(nothing, "/push/subscription", send("PUT", input)),
  unsubscribe: (input: PushUnsubscribe) =>
    request(nothing, "/push/subscription", send("DELETE", input)),
};

export const pushKeyQuery = queryOptions({
  queryKey: ["push", "key"],
  queryFn: pushApi.key,
  staleTime: Infinity,
});
