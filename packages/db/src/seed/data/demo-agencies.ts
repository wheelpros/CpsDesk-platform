import { USER_ROLES } from "../../schema";

type StaffRoleName = (typeof USER_ROLES)[number];

type DemoPerson = {
  role: StaffRoleName | "client";
  name: string;
};

export type DemoClientPerson = { name: string; email: string; phone?: string; whatsapp?: string };

export type DemoClient = {
  name: string;
  website?: string;
  description?: string;
  owner: DemoClientPerson;
  teammates: DemoClientPerson[];
  /** Staff on the client's team, by demo role. */
  team: StaffRoleName[];
};

/**
 * Two demo agencies, so the isolation boundary is visible from day one. Each
 * has one staff member per role (their email comes from demoEmail()) and two
 * client companies; client@<agency>.test owns the first.
 */
export const demoAgencies = [
  {
    subdomain: "acme",
    name: "Acme Agency",
    nameAr: "وكالة أكمي",
    defaultLocale: "en" as const,
    timeZone: "Europe/London",
    // The original portal's navy, with a logo for each theme.
    brandColor: null,
    logos: { light: "acme-logo.png", dark: "acme-logo-dark.png" },
    people: [
      { role: "director", name: "Acme Director" },
      { role: "account_manager", name: "Sara Account Manager" },
      { role: "super_admin", name: "Omar Super Admin" },
      { role: "admin", name: "Lina Admin" },
    ] satisfies DemoPerson[],
    clients: [
      {
        name: "Northwind Trading",
        website: "https://northwind.example",
        description: "Office supplies for small businesses.",
        owner: {
          name: "Northwind Owner",
          email: "client@acme.test",
          phone: "+44 20 7946 0000",
          whatsapp: "+44 7700 900000",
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
    ] satisfies DemoClient[],
    signUp: { name: "Grace Owen", email: "grace@brightpath.test", company: "Brightpath Studio" },
    // Invited but not yet signed up: no password until they accept.
    invitee: { role: "admin" as const, name: "Nadia New Hire" },
  },
  {
    subdomain: "beta",
    name: "Beta Studio",
    nameAr: "استوديو بيتا",
    defaultLocale: "ar" as const,
    timeZone: "Asia/Riyadh",
    // Its own colour and no logo, so the name stands in for one.
    brandColor: "#0f766e",
    logos: {},
    people: [
      { role: "director", name: "مدير بيتا" },
      { role: "account_manager", name: "مديرة الحسابات" },
      { role: "super_admin", name: "المشرف العام" },
      { role: "admin", name: "المسؤول" },
    ] satisfies DemoPerson[],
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
    ] satisfies DemoClient[],
    signUp: { name: "هدى علي", email: "huda@oasis-sweets.test", company: "حلويات الواحة" },
    invitee: { role: "admin" as const, name: "نادية الموظفة الجديدة" },
  },
];

/** new-hire@acme.test: the demo person with a pending invitation. */
export const inviteeEmail = (subdomain: string) => `new-hire@${subdomain}.test`;

/** director@acme.test, account-manager@acme.test, client@acme.test (Northwind's owner), ... */
export const demoEmail = (role: DemoPerson["role"], subdomain: string) =>
  `${role.replaceAll("_", "-")}@${subdomain}.test`;

export type DemoAgency = (typeof demoAgencies)[number];
