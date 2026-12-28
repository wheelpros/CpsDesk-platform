import type { Permission } from "@cpsdesk/permissions";
import {
  Building2,
  Cable,
  DoorOpen,
  KeyRound,
  Network,
  Palette,
  PanelsTopLeft,
  Users,
  type LucideIcon,
} from "lucide-react";

export const SETTINGS_SECTIONS = [
  "general",
  "branding",
  "sign-in",
  "staff",
  "permissions",
  "departments",
  "connected-apps",
  "demo-links",
] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

interface SectionDefinition {
  icon: LucideIcon;
  /** The key that opens it. Only the Director holds these. */
  permission: Permission;
  /** Its strings sit under settings.sections.<key>. */
  key: string;
}

export const SECTIONS: Record<SettingsSection, SectionDefinition> = {
  general: { icon: Building2, permission: "settings.manage", key: "general" },
  branding: { icon: Palette, permission: "settings.manage", key: "branding" },
  "sign-in": { icon: PanelsTopLeft, permission: "settings.manage", key: "signIn" },
  staff: { icon: Users, permission: "staff.manage", key: "staff" },
  permissions: { icon: KeyRound, permission: "permissions.manage", key: "permissions" },
  departments: { icon: Network, permission: "settings.manage", key: "departments" },
  "connected-apps": { icon: Cable, permission: "settings.manage", key: "connectedApps" },
  "demo-links": { icon: DoorOpen, permission: "settings.manage", key: "demoLinks" },
};

export function isSettingsSection(value: string): value is SettingsSection {
  return (SETTINGS_SECTIONS as readonly string[]).includes(value);
}

/** The browser tab's title for a section's own page. */
export function sectionTitleKey(pathname: string): string | undefined {
  const [, section] = /^\/settings\/([^/]+)\/?$/.exec(pathname) ?? [];
  return section && isSettingsSection(section)
    ? `settings.sections.${SECTIONS[section].key}.title`
    : undefined;
}

/** What a section may need besides a permission, since only some sites have it. */
export interface SiteOffers {
  managesApps?: boolean;
  givesDemoLinks?: boolean;
}

/**
 * Whether this person may open a section. Connected apps is the Director's
 * alone and exists only on the pilot site, so no permission opens it. Demo
 * links exist only on the main demo.
 */
export function isSectionOpen(
  section: SettingsSection,
  can: (permission: Permission) => boolean,
  { managesApps = false, givesDemoLinks = false }: SiteOffers = {},
) {
  if (section === "connected-apps") return managesApps;
  if (section === "demo-links" && !givesDemoLinks) return false;
  return can(SECTIONS[section].permission);
}

/** The sections this person may open, in hub order. */
export function sectionsFor(
  can: (permission: Permission) => boolean,
  offers?: SiteOffers,
): SettingsSection[] {
  return SETTINGS_SECTIONS.filter((section) => isSectionOpen(section, can, offers));
}
