import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SettingsHub } from "@/features/settings/hub/settings-hub";
import { SettingsSectionPage } from "@/features/settings/hub/settings-section-page";
import { appRoute } from "./app-route";
import { page } from "./menu-routes";

export const settingsRoute = page("/settings", SettingsHub);

export const settingsSectionRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings/$section",
  /** Roles & permissions opens on one person when Staff links to them. */
  validateSearch: z.object({ person: z.uuid().optional().catch(undefined) }),
  component: SettingsSectionPage,
});
