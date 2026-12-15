import { DEDICATED_SUBDOMAIN, type OpenAgency } from "@cpsdesk/contracts";
import { hasOtherAgencies, prepareAgency } from "@cpsdesk/db";
import { webUrlOf, type AppConfig } from "../../config";
import type { Mailer } from "../../core/mail/mailer";
import { checkAddress, type AddressCheck } from "./check-address";
import { inviteDirector } from "./invite-director";
import { withOwnerDb } from "./owner-db";

export interface PlatformAccess {
  config: AppConfig;
  /** cps_owner: the API's role can't create or change agencies. */
  ownerUrl: string;
  mailer?: Mailer;
  request?: typeof fetch;
}

export interface OpenedAgency {
  agencyId: string;
  signInUrl: string;
  isNew: boolean;
  /** "not_needed" once the Director has a password. */
  invitation: "sent" | "failed" | "not_needed";
  address: AddressCheck;
}

/**
 * Opens an agency: the row, its Director, the invitation, then a look at its
 * public address. Every step can be repeated, so after a failure the same
 * request carries on from where it stopped.
 */
export async function openAgency(
  input: OpenAgency,
  { config, ownerUrl, mailer, request }: PlatformAccess,
): Promise<OpenedAgency> {
  const { agencyId, isNew, directorHasPassword } = await prepare(input, ownerUrl);
  const invitation = directorHasPassword
    ? "not_needed"
    : await inviteDirector(
        config,
        { subdomain: input.subdomain, email: input.director.email },
        mailer,
      );
  return {
    agencyId,
    isNew,
    invitation,
    signInUrl: webUrlOf(config, input.subdomain, "/sign-in"),
    address: await checkAddress(config, { id: agencyId, subdomain: input.subdomain }, request),
  };
}

const prepare = (input: OpenAgency, ownerUrl: string) =>
  withOwnerDb(ownerUrl, async (db) => {
    if (input.subdomain === DEDICATED_SUBDOMAIN && (await hasOtherAgencies(db, input.subdomain)))
      throw new Error(`"${DEDICATED_SUBDOMAIN}" is only for a server that holds one company.`);
    return prepareAgency(db, input);
  });
