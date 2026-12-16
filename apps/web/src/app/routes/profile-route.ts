import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ProfilePage } from "@/features/profile/profile-page";
import { PROFILE_TABS } from "@/features/profile/profile-tabs";
import { appRoute } from "./app-route";

/** Your own page; `tab` keeps a client's chosen tab across a reload. */
export const profileRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/profile",
  validateSearch: z.object({ tab: z.enum(PROFILE_TABS).optional().catch(undefined) }),
  component: ProfilePage,
});
