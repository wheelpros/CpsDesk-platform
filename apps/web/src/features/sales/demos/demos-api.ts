import {
  demoLinkListSchema,
  demoLinkSchema,
  savedDemoLinkSchema,
  sentDemoSchema,
  type CreateDemo,
  type DemoLinkList,
  type ExtendDemoLink,
} from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";
import { DESK_KEY } from "../common/use-desk-refresh";

const DEMOS = "/sales/demos";

export const demosApi = {
  page: (page: number) => request(demoLinkListSchema, withParams(DEMOS, { page })),
  of: (ids: string[]) => request(demoLinkListSchema, withParams(DEMOS, { ids: ids.join(",") })),
  create: (input: CreateDemo) => request(sentDemoSchema, DEMOS, send("POST", input)),
  createFor: (requestId: string, input: CreateDemo) =>
    request(sentDemoSchema, `/sales/requests/${requestId}/demo`, send("POST", input)),
  link: (id: string) => request(savedDemoLinkSchema, `${DEMOS}/${id}/link`),
  email: (id: string) => request(z.null(), `${DEMOS}/${id}/email`, send("POST")),
  extend: (id: string, input: ExtendDemoLink) =>
    request(demoLinkSchema, `${DEMOS}/${id}/extend`, send("POST", input)),
  stop: (id: string) => request(demoLinkSchema, `${DEMOS}/${id}/stop`, send("POST")),
  remove: (id: string) => request(z.null(), `${DEMOS}/${id}`, send("DELETE")),
};

const ASK_AGAIN_MS = 5_000;

/** Asks again while a demo is being made, so its row turns ready by itself. */
const whilePreparing = ({ state }: { state: { data?: DemoLinkList } }) =>
  state.data?.items.some((demo) => demo.state === "preparing") ? ASK_AGAIN_MS : false;

export const demosQuery = (page: number) =>
  queryOptions({
    queryKey: [DESK_KEY, "demos", page],
    queryFn: () => demosApi.page(page),
    placeholderData: keepPreviousData,
    refetchInterval: whilePreparing,
  });

export const savedLinkQuery = (id: string) =>
  queryOptions({ queryKey: [DESK_KEY, "link", id], queryFn: () => demosApi.link(id) });

/** The demos with these ids, a page of them at most. */
export const demosOfQuery = (ids: string[]) =>
  queryOptions({
    queryKey: [DESK_KEY, "demos-of", ids],
    queryFn: () => demosApi.of(ids),
    placeholderData: keepPreviousData,
    refetchInterval: whilePreparing,
  });
