import {
  demoLinkListSchema,
  demoLinkSchema,
  madeDemoLinkSchema,
  type CreateDemo,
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
  create: (input: CreateDemo) => request(madeDemoLinkSchema, DEMOS, send("POST", input)),
  extend: (id: string, input: ExtendDemoLink) =>
    request(demoLinkSchema, `${DEMOS}/${id}/extend`, send("POST", input)),
  stop: (id: string) => request(demoLinkSchema, `${DEMOS}/${id}/stop`, send("POST")),
  remove: (id: string) => request(z.null(), `${DEMOS}/${id}`, send("DELETE")),
};

const ASK_AGAIN_MS = 5_000;

/** Asks again while a demo is being made, so its row turns ready by itself. */
export const demosQuery = (page: number) =>
  queryOptions({
    queryKey: [DESK_KEY, "demos", page],
    queryFn: () => demosApi.page(page),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) =>
      state.data?.items.some((demo) => demo.state === "preparing") ? ASK_AGAIN_MS : false,
  });
