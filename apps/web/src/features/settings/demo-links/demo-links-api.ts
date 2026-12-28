import {
  demoLinkListSchema,
  demoLinkSchema,
  madeDemoLinkSchema,
  type CreateDemoLink,
  type ExtendDemoLink,
} from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";

const LINKS = "/demo/links";

export const demoLinksApi = {
  page: (page: number) => request(demoLinkListSchema, withParams(LINKS, { page })),
  create: (input: CreateDemoLink) => request(madeDemoLinkSchema, LINKS, send("POST", input)),
  extend: (id: string, input: ExtendDemoLink) =>
    request(demoLinkSchema, `${LINKS}/${id}/extend`, send("POST", input)),
  stop: (id: string) => request(demoLinkSchema, `${LINKS}/${id}/stop`, send("POST")),
  remove: (id: string) => request(z.null(), `${LINKS}/${id}`, send("DELETE")),
};

export const DEMO_LINKS_KEY = ["settings", "demo-links"] as const;

const ASK_AGAIN_MS = 5_000;

/** Asks again while a demo is being made, so its row turns ready by itself. */
export const demoLinksQuery = (page: number) =>
  queryOptions({
    queryKey: [...DEMO_LINKS_KEY, page],
    queryFn: () => demoLinksApi.page(page),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) =>
      state.data?.items.some((link) => link.state === "preparing") ? ASK_AGAIN_MS : false,
  });
