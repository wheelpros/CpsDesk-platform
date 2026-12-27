import {
  demoRequestPageSchema,
  demoRequestSchema,
  type DemoRequestStatus,
} from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";
import type { RequestsSearch } from "./requests-search";

const REQUESTS = "/sales/requests";

export const requestsApi = {
  page: ({ q, status, page }: RequestsSearch) =>
    request(demoRequestPageSchema, withParams(REQUESTS, { search: q, status, page })),
  setStatus: (id: string, status: DemoRequestStatus) =>
    request(demoRequestSchema, `${REQUESTS}/${id}/status`, send("POST", { status })),
  saveNote: (id: string, note: string) =>
    request(demoRequestSchema, `${REQUESTS}/${id}/note`, send("PUT", { note })),
  remove: (id: string) => request(z.null(), `${REQUESTS}/${id}`, send("DELETE")),
};

export const REQUESTS_KEY = ["sales", "requests"] as const;

/** Asked again every minute, like the badge: requests arrive while the page is open. */
export const requestsQuery = (search: RequestsSearch) =>
  queryOptions({
    queryKey: [...REQUESTS_KEY, search],
    queryFn: () => requestsApi.page(search),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
