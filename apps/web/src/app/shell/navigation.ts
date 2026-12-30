import type { CurrentUser, ShellCounts } from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import {
  Bell,
  Briefcase,
  Cable,
  Calendar,
  CircleHelp,
  ClipboardCheck,
  FileText,
  Folder,
  History,
  LayoutDashboard,
  MessageCircle,
  MessageCircleQuestion,
  PanelsTopLeft,
  Settings,
  SquareCheckBig,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

/*
 * The one list of menu pages, in the original portal's order (assets/admin-nav.js).
 * Staff and clients share URLs; each route draws the staff or the client page
 * by who is signed in. Hiding a link is presentation only: the API checks
 * every request again.
 */

export type MenuPath =
  | "/"
  | "/forms"
  | "/content"
  | "/projects"
  | "/inquiries"
  | "/clients"
  | "/documents"
  | "/appointments"
  | "/messages"
  | "/notifications"
  | "/tracking"
  | "/activity-reports"
  | "/settings"
  | "/connected-apps"
  | "/help"
  | "/profile";

export interface MenuItem {
  to: MenuPath;
  /** Locale key of the page's name. */
  label: string;
  icon: LucideIcon;
  /** The permission that opens the page. None: everyone of that kind may open it. */
  page?: Permission;
  /** Opens the page too, for someone given only a part of it. */
  part?: Permission;
  badge?: keyof ShellCounts;
  /** Shown while its badge has something waiting, even with the page switched off. */
  showWhileWaiting?: true;
  /** Clients only: the company's owner may open it, their teammates may not. */
  ownerOnly?: true;
}

export type MenuPerson = Pick<CurrentUser, "kind" | "permissions" | "ownsCompany">;

const STAFF_MENU: readonly MenuItem[] = [
  { to: "/", label: "nav.dashboard", icon: LayoutDashboard, page: "pages.dashboard" },
  {
    to: "/forms",
    label: "nav.forms",
    icon: SquareCheckBig,
    page: "pages.forms",
    badge: "teamForms",
  },
  { to: "/content", label: "nav.content", icon: PanelsTopLeft, page: "pages.content" },
  {
    to: "/projects",
    label: "nav.projectManagement",
    icon: Briefcase,
    page: "pages.projects",
  },
  {
    to: "/inquiries",
    label: "nav.inquiries",
    icon: MessageCircleQuestion,
    page: "inquiries.read",
    badge: "inquiries",
  },
  { to: "/clients", label: "nav.clientsManagement", icon: Users, page: "clients.details" },
  {
    to: "/documents",
    label: "nav.documents",
    icon: Folder,
    page: "pages.files",
    badge: "contracts",
  },
  { to: "/appointments", label: "nav.appointments", icon: Calendar, page: "calendar.use" },
  {
    to: "/messages",
    label: "nav.messages",
    icon: MessageCircle,
    page: "pages.messages",
    badge: "messages",
  },
  {
    to: "/notifications",
    label: "nav.notifications",
    icon: Bell,
    page: "pages.notifications",
    badge: "notifications",
  },
  { to: "/tracking", label: "nav.tracking", icon: History, page: "events.view" },
  {
    to: "/activity-reports",
    label: "nav.activityReports",
    icon: ClipboardCheck,
    page: "pages.daily_reports",
    badge: "activityReports",
    showWhileWaiting: true,
  },
  {
    to: "/settings",
    label: "nav.settings",
    icon: Settings,
    page: "settings.manage",
    part: "help.manage",
  },
];

const CLIENT_MENU: readonly MenuItem[] = [
  { to: "/", label: "nav.dashboard", icon: LayoutDashboard },
  { to: "/forms", label: "nav.forms", icon: FileText },
  { to: "/projects", label: "nav.projects", icon: Briefcase },
  { to: "/content", label: "nav.content", icon: PanelsTopLeft },
  { to: "/documents", label: "nav.documents", icon: Folder, badge: "contracts" },
  {
    to: "/messages",
    label: "nav.messages",
    icon: MessageCircle,
    badge: "messages",
  },
  {
    to: "/notifications",
    label: "nav.notifications",
    icon: Bell,
    badge: "notifications",
  },
  { to: "/settings", label: "nav.settings", icon: Settings, ownerOnly: true },
  { to: "/help", label: "nav.help", icon: CircleHelp },
];

/** Pages reached from the account menu rather than the sidebar. */
export const ACCOUNT_PROFILE: MenuItem = { to: "/profile", label: "nav.profile", icon: User };
export const CONNECTED_APPS: MenuItem = {
  to: "/connected-apps",
  label: "nav.connectedApps",
  icon: Cable,
};

function isOpen(person: MenuPerson, item: MenuItem, counts: ShellCounts): boolean {
  if (
    item.badge === "teamForms" &&
    person.kind === "staff" &&
    (counts.teamForms !== undefined ||
      person.permissions.includes("team_forms.send") ||
      person.permissions.includes("team_forms.responses"))
  )
    return true;
  if (item.ownerOnly && !person.ownsCompany) return false;
  if (!item.page || person.permissions.includes(item.page)) return true;
  if (item.part && person.permissions.includes(item.part)) return true;
  return Boolean(item.showWhileWaiting && item.badge && (counts[item.badge] ?? 0) > 0);
}

/** The sidebar for this person: every page they may open, in menu order. */
export function menuFor(person: MenuPerson, counts: ShellCounts = {}): MenuItem[] {
  if (person.kind === "client") return CLIENT_MENU.filter((item) => isOpen(person, item, counts));
  return STAFF_MENU.filter((item) => isOpen(person, item, counts));
}

const owns = (item: MenuItem, pathname: string) =>
  item.to === "/" ? pathname === "/" : pathname === item.to || pathname.startsWith(`${item.to}/`);

/**
 * The menu item a path belongs to: its own, or for a page under it
 * (/projects/42) the section it sits in.
 */
export function activeItem(items: readonly MenuItem[], pathname: string): MenuItem | undefined {
  return items.find((item) => owns(item, pathname));
}

/** Every page a person of this kind could have, opened or not. */
function pagesOf(kind: MenuPerson["kind"]): readonly MenuItem[] {
  return kind === "client"
    ? [...CLIENT_MENU, CONNECTED_APPS, ACCOUNT_PROFILE]
    : [...STAFF_MENU, CONNECTED_APPS, ACCOUNT_PROFILE];
}

/** The page a path belongs to for this person, whether or not they may open it. */
export function pageAt(person: MenuPerson, pathname: string): MenuItem | undefined {
  return activeItem(pagesOf(person.kind), pathname);
}

/** Whether this person may open the page at a path. Paths outside their menu are closed. */
export function canOpen(person: MenuPerson, pathname: string, counts: ShellCounts = {}): boolean {
  const page = pageAt(person, pathname);
  if (page?.badge === "teamForms" && pathname !== "/forms" && pathname !== "/forms/")
    return person.permissions.includes("pages.forms");
  return Boolean(page && isOpen(person, page, counts));
}

/** Where to send someone who opened a page they can't: the first one they can, or their profile. */
export function firstPage(person: MenuPerson, counts: ShellCounts = {}): MenuPath {
  return menuFor(person, counts)[0]?.to ?? "/profile";
}
