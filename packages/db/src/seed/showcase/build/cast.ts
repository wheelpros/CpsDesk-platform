import type { DemoCast, DemoClient } from "../../data/demo-agencies";
import type { SampleClient, SampleTexts } from "../sample-texts";
import { people } from "../shared/people";

/** Where a sample client can be reached, in the Saudi format the agency uses. */
const phone = (last: string) => `+966 55 ${last}`;
const mail = (mailbox: string) => `${mailbox}@demo.test`;

const about = (client: SampleClient) => ({
  name: client.name.ar,
  website: client.website,
  description: client.about.ar,
});

/**
 * A Riyadh company with four staff and five clients, stored in Arabic and
 * shown in each visitor's language. The people are the same in every type;
 * whom they work for is not.
 */
export const castOf = ({ clients }: SampleTexts): DemoCast => ({
  defaultLocale: "ar",
  timeZone: "Asia/Riyadh",
  brandColor: "#0f766e",
  logos: {},
  support: { email: mail("support") },
  people: [
    { role: "director", name: people.director.ar },
    { role: "account_manager", name: people.accountManager.ar },
    { role: "super_admin", name: people.superAdmin.ar },
    { role: "admin", name: people.admin.ar },
  ],
  clients: clientsOf(clients),
  signUp: {
    name: people.signUp.ar,
    email: clients.signUp.email,
    company: clients.signUp.name.ar,
  },
  invitee: { role: "admin", name: people.invitee.ar },
});

function clientsOf({ first, second, third, fourth, fifth }: SampleTexts["clients"]): DemoClient[] {
  return [
    {
      ...about(first),
      phone: phone("210 4471"),
      whatsapp: phone("210 4471"),
      owner: { name: people.firstOwner.ar, email: mail("client") },
      teammates: [{ name: people.firstTeammate.ar, email: mail(`${first.mailbox}-team`) }],
      team: ["account_manager", "super_admin"],
    },
    {
      ...about(second),
      phone: phone("318 2290"),
      owner: { name: people.secondOwner.ar, email: mail(second.mailbox) },
      teammates: [],
      team: ["account_manager", "admin"],
    },
    {
      ...about(third),
      phone: phone("402 7718"),
      owner: { name: people.thirdOwner.ar, email: mail(third.mailbox) },
      teammates: [{ name: people.thirdTeammate.ar, email: mail(`${third.mailbox}-team`) }],
      team: ["super_admin"],
    },
    {
      ...about(fourth),
      whatsapp: phone("515 3304"),
      owner: { name: people.fourthOwner.ar, email: mail(fourth.mailbox) },
      teammates: [],
      team: ["account_manager", "admin"],
    },
    {
      name: fifth.name.ar,
      owner: { name: people.fifthOwner.ar, email: mail(fifth.mailbox) },
      teammates: [],
      team: [],
    },
  ];
}
