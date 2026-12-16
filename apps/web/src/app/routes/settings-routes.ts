import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { COMPANY_TABS } from "@/features/company/company-tabs";
import { SettingsSectionPage } from "@/features/settings/hub/settings-section-page";
import { SettingsPage } from "@/features/settings/settings-page";
import { appRoute } from "./app-route";

export const settingsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings",
  /** Keeps a client's chosen tab across a reload. */
  validateSearch: z.object({ tab: z.enum(COMPANY_TABS).optional().catch(undefined) }),
  component: SettingsPage,
});

export const settingsSectionRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings/$section",
  /** Roles & permissions opens on one person when Staff links to them. */
  validateSearch: z.object({ person: z.uuid().optional().catch(undefined) }),
  component: SettingsSectionPage,
});
