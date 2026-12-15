import { openAgencySchema, openDedicatedAgencySchema, type OpenAgency } from "@cpsdesk/contracts";
import { openAgency, type OpenedAgency } from "../../platform/agencies/open-agency";
import { commandOf } from "./command";

export const create = commandOf({
  usage: `create --subdomain acme --name "Acme" --locale en \\
      --director-name "Sara Ahmed" --director-email sara@example.com \\
      [--name-ar "..."] [--time-zone Europe/London] [--brand-color "#0f766e"] [--dedicated]`,
  options: {
    subdomain: { type: "string" },
    name: { type: "string" },
    "name-ar": { type: "string" },
    locale: { type: "string" },
    "time-zone": { type: "string" },
    "brand-color": { type: "string" },
    "director-name": { type: "string" },
    "director-email": { type: "string" },
    dedicated: { type: "boolean" },
  },
  parse: (values): OpenAgency =>
    (values.dedicated ? openDedicatedAgencySchema : openAgencySchema).parse({
      subdomain: values.subdomain,
      name: values.name,
      nameAr: values["name-ar"],
      defaultLocale: values.locale,
      timeZone: values["time-zone"],
      brandColor: values["brand-color"],
      director: { name: values["director-name"], email: values["director-email"] },
    }),
  async run(input, access) {
    const opened = await openAgency(input, access);
    return { lines: reportOf(input, opened), isComplete: isComplete(opened) };
  },
});

const isComplete = ({ invitation, address }: OpenedAgency) =>
  invitation !== "failed" && address === "ok";

const INVITATION: Record<OpenedAgency["invitation"], string> = {
  sent: "Invitation: sent to the Director",
  failed: "Invitation: NOT sent. Fix the mail settings, then run the same command again",
  not_needed: "Invitation: not needed, the Director has already joined",
};

const ADDRESS: Record<OpenedAgency["address"], string> = {
  ok: "Address: answers as this agency",
  unreachable: "Address: NOT reachable yet. Check DNS, the certificate and the proxy route",
  wrong_agency: "Address: answers as ANOTHER agency. Check the proxy route before sharing it",
};

const reportOf = (input: OpenAgency, opened: OpenedAgency) => [
  `${opened.isNew ? "Created" : "Found"} ${input.name} (${opened.agencyId})`,
  `Sign-in: ${opened.signInUrl}`,
  INVITATION[opened.invitation],
  ADDRESS[opened.address],
];
