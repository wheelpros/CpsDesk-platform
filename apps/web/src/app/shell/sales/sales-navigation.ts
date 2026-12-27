import type { ShellCounts } from "@cpsdesk/contracts";
import { ACCOUNT_PROFILE, type MenuPerson } from "../navigation";

/** A page in the sales desk's navbar. */
export interface DeskPage {
  to: "/demo-requests" | "/demo-links";
  /** Locale key of the page's name. */
  label: string;
  badge?: keyof ShellCounts;
}

export const DESK_PAGES: readonly DeskPage[] = [
  { to: "/demo-requests", label: "sales.nav.requests", badge: "demoRequests" },
  { to: "/demo-links", label: "sales.nav.demos" },
];

/** The desk's work is the Director's. The API checks every request again. */
export const worksAtDesk = ({ permissions }: MenuPerson) => permissions.includes("settings.manage");

/** The navbar for this person. */
export const deskPagesFor = (person: MenuPerson) => (worksAtDesk(person) ? DESK_PAGES : []);

/** The page at a path, if this person may open it. The portal's own pages are closed here. */
export function openDeskPage(person: MenuPerson, pathname: string) {
  return [...deskPagesFor(person), ACCOUNT_PROFILE].find(({ to }) => pathname === to);
}

/** Where to send someone who opened anything else. */
export const firstDeskPage = (person: MenuPerson) =>
  worksAtDesk(person) ? DESK_PAGES[0]!.to : ACCOUNT_PROFILE.to;
