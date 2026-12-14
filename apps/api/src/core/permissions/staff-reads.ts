import { AREA_PAGE_KEYS, type Permission } from "@cpsdesk/permissions";

function page(area: keyof typeof AREA_PAGE_KEYS): Permission {
  const permission = AREA_PAGE_KEYS[area];
  if (!permission) throw new Error(`Missing page permission for ${area}`);
  return permission;
}

export const staffReads = {
  clients: page("clients"),
  projects: page("projects"),
  meetings: page("calendar"),
  notifications: page("notifications"),
  myWork: page("dashboard"),
};
