import type { DbLocale, USER_ROLES } from "../../schema";

type StaffRoleName = (typeof USER_ROLES)[number];

type DemoPerson = {
  role: StaffRoleName;
  name: string;
};

export type DemoClientPerson = { name: string; email: string };

export type DemoClient = {
  name: string;
  legalName?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  description?: string;
  owner: DemoClientPerson;
  teammates: DemoClientPerson[];
  /** Staff on the client's team, by demo role. */
  team: StaffRoleName[];
};

/** An agency's people, clients and looks, whatever it is called and wherever its address is. */
export interface DemoCast {
  defaultLocale: DbLocale;
  timeZone: string;
  brandColor: string | null;
  /** Logo files in packages/db/assets, per theme. */
  logos: Partial<Record<"light" | "dark", string>>;
  /** What clients are shown as its contact. An agency may give neither. */
  support?: { email: string; whatsapp?: string };
  people: DemoPerson[];
  clients: DemoClient[];
  signUp: { name: string; email: string; company: string };
}

export interface DemoAgency extends DemoCast {
  subdomain: string;
  name: string;
  nameAr: string;
  /** Invited but not yet signed up: no password until they accept. */
  invitee: { role: StaffRoleName; name: string };
}

/**
 * Two demo agencies, so the isolation boundary is visible from day one. Each
 * has one staff member per role (their email comes from demoEmail()) and two
 * client companies; client@<agency>.test owns the first.
 */
export const demoAgencies: DemoAgency[] = [
  {
    subdomain: "acme",
    name: "Acme Agency",
    nameAr: "وكالة أكمي",
    defaultLocale: "en",
    timeZone: "Europe/London",
    // The original portal's navy, with a logo for each theme.
    brandColor: null,
    logos: { light: "acme-logo.png", dark: "acme-logo-dark.png" },
    support: { email: "support@acme.test", whatsapp: "+44 7700 900100" },
    people: [
      { role: "director", name: "Acme Director" },
      { role: "account_manager", name: "Sara Account Manager" },
      { role: "super_admin", name: "Omar Super Admin" },
      { role: "admin", name: "Lina Admin" },
    ],
    clients: [
      {
        name: "Northwind Trading",
        legalName: "Northwind Trading Ltd",
        phone: "+44 20 7946 0000",
        whatsapp: "+44 7700 900000",
        website: "https://northwind.example",
        description: "Office supplies for small businesses.",
        owner: {
          name: "Northwind Owner",
          email: "client@acme.test",
        },
        teammates: [{ name: "Nora Teammate", email: "teammate@acme.test" }],
        team: ["account_manager", "super_admin", "admin"],
      },
      {
        name: "Blue Dune Cafe",
        owner: { name: "Blue Dune Owner", email: "blue-dune@acme.test" },
        teammates: [],
        team: [],
      },
    ],
    signUp: { name: "Grace Owen", email: "grace@brightpath.test", company: "Brightpath Studio" },
    // Invited but not yet signed up: no password until they accept.
    invitee: { role: "admin", name: "Nadia New Hire" },
  },
  {
    subdomain: "beta",
    name: "Beta Studio",
    nameAr: "استوديو بيتا",
    defaultLocale: "ar",
    timeZone: "Asia/Riyadh",
    // Its own colour, no logo, so the name stands in for one, and no support contact.
    brandColor: "#0f766e",
    logos: {},
    people: [
      { role: "director", name: "مدير بيتا" },
      { role: "account_manager", name: "مديرة الحسابات" },
      { role: "super_admin", name: "المشرف العام" },
      { role: "admin", name: "المسؤول" },
    ],
    clients: [
      {
        name: "مطاعم الواحة",
        owner: { name: "صاحب مطاعم الواحة", email: "client@beta.test" },
        teammates: [],
        team: ["account_manager"],
      },
      {
        name: "Falcon Logistics",
        owner: { name: "Falcon Owner", email: "falcon@beta.test" },
        teammates: [],
        team: [],
      },
    ],
    signUp: { name: "هدى علي", email: "huda@oasis-sweets.test", company: "حلويات الواحة" },
    invitee: { role: "admin", name: "نادية الموظفة الجديدة" },
  },
];

/** new-hire@acme.test: a test agency's person with a pending invitation. */
export const inviteeEmail = (subdomain: string) => `new-hire@${subdomain}.test`;

/** director@acme.test, account-manager@acme.test, client@acme.test (Northwind's owner), ... */
export const demoEmail = (role: StaffRoleName | "client", subdomain: string) =>
  `${role.replaceAll("_", "-")}@${subdomain}.test`;
