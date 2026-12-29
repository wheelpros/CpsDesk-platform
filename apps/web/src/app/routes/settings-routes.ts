import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { COMPANY_TABS } from "@/features/company/company-tabs";
import { staffSearchSchema } from "@/features/settings/staff/staff-search";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

export const settingsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings",
  /** Keeps a client's chosen tab across a reload. */
  validateSearch: z.object({ tab: z.enum(COMPANY_TABS).optional().catch(undefined) }),
  component: lazyPage(() => import("@/features/settings/settings-page"), "SettingsPage"),
});

export const settingsSectionRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings/$section",
  /** The Staff list's filters; and Roles & permissions opens on one person when Staff links to them. */
  validateSearch: staffSearchSchema.extend({ person: z.uuid().optional().catch(undefined) }),
  component: lazyPage(
    () => import("@/features/settings/hub/settings-section-page"),
    "SettingsSectionPage",
  ),
});
