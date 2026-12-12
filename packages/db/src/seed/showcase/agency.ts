import type { DemoAgency } from "../data/demo-agencies";
import { companies } from "./texts/companies";
import { people } from "./texts/people";

/** Where a showcase person can be reached, in the Saudi format the agency uses. */
const phone = (last: string) => `+966 55 ${last}`;

/**
 * The public demo site's agency: a Riyadh studio with five clients, stored in
 * Arabic and shown in each visitor's language. Only seedDemoSite uses it, so
 * the test agencies stay as small as the tests expect.
 */
export const showcaseAgency: DemoAgency = {
  subdomain: "demo",
  name: "CpsDesk",
  nameAr: "CpsDesk",
  defaultLocale: "ar",
  timeZone: "Asia/Riyadh",
  brandColor: "#0f766e",
  logos: {},
  people: [
    { role: "director", name: people.director.ar },
    { role: "account_manager", name: people.accountManager.ar },
    { role: "super_admin", name: people.superAdmin.ar },
    { role: "admin", name: people.admin.ar },
  ],
  clients: [
    {
      name: companies.oasis.ar,
      website: "https://oasis-restaurants.example",
      description: companies.oasisAbout.ar,
      owner: {
        name: people.oasisOwner.ar,
        email: "client@demo.test",
        phone: phone("210 4471"),
        whatsapp: phone("210 4471"),
      },
      teammates: [{ name: people.oasisTeammate.ar, email: "oasis-team@demo.test" }],
      team: ["account_manager", "super_admin"],
    },
    {
      name: companies.lumen.ar,
      website: "https://lumen-dental.example",
      description: companies.lumenAbout.ar,
      owner: { name: people.lumenOwner.ar, email: "lumen@demo.test", phone: phone("318 2290") },
      teammates: [],
      team: ["account_manager", "admin"],
    },
    {
      name: companies.cedar.ar,
      website: "https://cedar-realestate.example",
      description: companies.cedarAbout.ar,
      owner: { name: people.cedarOwner.ar, email: "cedar@demo.test", phone: phone("402 7718") },
      teammates: [{ name: people.cedarTeammate.ar, email: "cedar-team@demo.test" }],
      team: ["super_admin"],
    },
    {
      name: companies.nile.ar,
      website: "https://nile-fashion.example",
      description: companies.nileAbout.ar,
      owner: { name: people.nileOwner.ar, email: "nile@demo.test", whatsapp: phone("515 3304") },
      teammates: [],
      team: ["account_manager", "admin"],
    },
    {
      name: companies.falcon.ar,
      owner: { name: people.falconOwner.ar, email: "falcon@demo.test" },
      teammates: [],
      team: [],
    },
  ],
  signUp: {
    name: people.signUp.ar,
    email: "sweets@oasis-sweets.test",
    company: companies.signUp.ar,
  },
  invitee: { role: "admin", name: people.invitee.ar },
};
