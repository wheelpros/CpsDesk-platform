import { linkOptionSchema } from "@cpsdesk/contracts";
import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

/**
 * Messages; `chat` is the open chat, so a link or a reload lands in it,
 * `at` a message in it to bring into view, and `link` the portal item a
 * page sent along for the first message.
 */
export const messagesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/messages",
  validateSearch: z.object({
    chat: z.uuid().optional().catch(undefined),
    at: z.uuid().optional().catch(undefined),
    link: linkOptionSchema.optional().catch(undefined),
  }),
  component: lazyPage(() => import("@/features/messages/messages-page"), "MessagesPage"),
});
