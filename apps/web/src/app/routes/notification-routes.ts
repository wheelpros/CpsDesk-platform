import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

/**
 * `open` is the notice a browser push stands for: it is read and followed.
 * `announcement` shows an announcement over the page.
 */
export const notificationsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/notifications",
  validateSearch: z.object({
    open: z.uuid().optional().catch(undefined),
    announcement: z.uuid().optional().catch(undefined),
  }),
  component: lazyPage(
    () => import("@/features/notifications/page/notifications-page"),
    "NotificationsPage",
  ),
});
