import type { Permission } from "@cpsdesk/permissions";
import {
  Building2,
  Cable,
  CircleHelp,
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
  "help-center",
  "staff",
  "permissions",
  "departments",
  "connected-apps",
] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

interface SectionDefinition {
  icon: LucideIcon;
  /** The key that opens it. The Director can give others the Help Center's; the rest stay theirs. */
  permission: Permission;
  /** Its strings sit under settings.sections.<key>. */
  key: string;
}

export const SECTIONS: Record<SettingsSection, SectionDefinition> = {
  general: { icon: Building2, permission: "settings.manage", key: "general" },
  branding: { icon: Palette, permission: "settings.manage", key: "branding" },
  "sign-in": { icon: PanelsTopLeft, permission: "settings.manage", key: "signIn" },
  "help-center": { icon: CircleHelp, permission: "help.manage", key: "helpCenter" },
  staff: { icon: Users, permission: "staff.manage", key: "staff" },
  permissions: { icon: KeyRound, permission: "permissions.manage", key: "permissions" },
  departments: { icon: Network, permission: "settings.manage", key: "departments" },
  "connected-apps": { icon: Cable, permission: "settings.manage", key: "connectedApps" },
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

/**
 * Whether this person may open a section. Connected apps is the Director's
 * alone and exists only on the pilot site, so no permission opens it.
 */
export function isSectionOpen(
  section: SettingsSection,
  can: (permission: Permission) => boolean,
  managesApps: boolean,
) {
  return section === "connected-apps" ? managesApps : can(SECTIONS[section].permission);
}

/** The sections this person may open, in hub order. */
export function sectionsFor(
  can: (permission: Permission) => boolean,
  managesApps = false,
): SettingsSection[] {
  return SETTINGS_SECTIONS.filter((section) => isSectionOpen(section, can, managesApps));
}
