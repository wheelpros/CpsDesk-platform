import type { Permission } from "@cpsdesk/permissions";
import {
  Building2,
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
] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

interface SectionDefinition {
  icon: LucideIcon;
  /** The key that opens it: the Director holds them all, others by a one-person grant. */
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
};

export function isSettingsSection(value: string): value is SettingsSection {
  return (SETTINGS_SECTIONS as readonly string[]).includes(value);
}

/** The sections this person may open, in hub order. */
export function sectionsFor(can: (permission: Permission) => boolean): SettingsSection[] {
  return SETTINGS_SECTIONS.filter((section) => can(SECTIONS[section].permission));
}
