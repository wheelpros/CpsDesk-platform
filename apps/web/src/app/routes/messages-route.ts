import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MessagesPage } from "@/features/messages/messages-page";
import { appRoute } from "./app-route";

/** Messages; `chat` is the open chat, so a link or a reload lands in it. */
export const messagesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/messages",
  validateSearch: z.object({ chat: z.uuid().optional().catch(undefined) }),
  component: MessagesPage,
});
