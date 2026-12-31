import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { MailService } from "../../../core/mail/mail.service";
import { PreferencesService } from "../../notifications/preferences/preferences.service";
import type { NotificationEvent } from "../../notifications/record/notification-event";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import type { ContractMessage } from "./contract-copy";
import { contractEmail } from "./contract.email";
import { ContractRecipientsRepository } from "./contract-recipients.repository";

type Person = UserRow | null;
type ContractNotice = NotificationEvent<
  "contracts.to_sign" | "contracts.signed" | "contracts.changes_requested" | "contracts.ending"
>;

/**
 * Tells people about contracts: a notification, and an email for those who
 * want files by email. Each names the contract and links to it. Its text
 * never leaves the portal.
 */
@Injectable()
export class ContractNotifier {
  constructor(
    private readonly people: ContractRecipientsRepository,
    private readonly notifications: NotificationRecorder,
    private readonly preferences: PreferencesService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Whoever still has to sign, so not a sender who signed it as they sent it. */
  async sent(agency: AgencyRow, contractId: string, signed?: UserRow): Promise<void> {
    const found = await this.people.peopleOf(agency.id, contractId);
    if (!found) return;
    const to = distinct([found.staffSigner, found.clientSigner], signed);
    const params = { title: found.title };
    await this.notify(agency, { type: "contracts.to_sign", targetId: contractId, params }, to);
    await this.email(agency, contractId, to, { event: "to_sign", title: found.title });
  }

  /** The team after each signature. With the last one everyone gets an email to keep, the signer too. */
  async signed(
    agency: AgencyRow,
    contractId: string,
    signer: UserRow,
    complete: boolean,
  ): Promise<void> {
    const found = await this.people.peopleOf(agency.id, contractId);
    if (!found) return;
    const { title, author, staffSigner, clientSigner } = found;
    const concerned = [author, staffSigner, complete ? clientSigner : null];
    const params = { title, actor: signer.name };
    await this.notify(
      agency,
      { type: "contracts.signed", targetId: contractId, params },
      distinct(concerned, signer),
    );
    const message: ContractMessage = complete
      ? { event: "complete", title }
      : { event: "signed", title, by: signer.name };
    const emailed = complete ? distinct([...concerned, signer]) : distinct(concerned, signer);
    await this.email(agency, contractId, emailed, message);
  }

  async changesRequested(agency: AgencyRow, contractId: string, by: UserRow): Promise<void> {
    const found = await this.people.peopleOf(agency.id, contractId);
    if (!found) return;
    const to = distinct([found.author, found.staffSigner], by);
    const params = { title: found.title, actor: by.name };
    await this.notify(
      agency,
      { type: "contracts.changes_requested", targetId: contractId, params },
      to,
    );
    const message = { event: "changes_requested", title: found.title, by: by.name } as const;
    await this.email(agency, contractId, to, message);
  }

  /** Only the team: whether to renew is for them to bring up with the client. */
  async ending(agencyId: string, contractId: string): Promise<void> {
    const found = await this.people.peopleOf(agencyId, contractId);
    if (!found?.endsOn) return;
    const { title, endsOn } = found;
    const agency = await this.people.agency(agencyId);
    const to = distinct([found.author, found.staffSigner]);
    const params = { title, endsOn };
    await this.notify(agency, { type: "contracts.ending", targetId: contractId, params }, to);
    await this.email(agency, contractId, to, { event: "ending", title, endsOn });
  }

  /** Earlier notices about it stay, without a link. */
  deleted(agencyId: string, contractId: string): Promise<void> {
    return this.notifications.targetGone(agencyId, "contracts.to_sign", contractId);
  }

  private async notify(
    agency: AgencyRow,
    notice: Omit<ContractNotice, "recipientIds">,
    to: readonly UserRow[],
  ): Promise<void> {
    const recipientIds = to.map((person) => person.id);
    await this.notifications.notify(agency.id, { ...notice, recipientIds });
  }

  private async email(
    agency: AgencyRow,
    contractId: string,
    to: readonly UserRow[],
    message: ContractMessage,
  ): Promise<void> {
    const url = webUrlOf(this.config, agency.subdomain, `/documents/contracts/${contractId}`);
    for (const person of await this.preferences.wantingEmail(agency.id, to, "files")) {
      const locale = person.locale ?? agency.defaultLocale;
      const brand = { name: agencyNameIn(agency, locale), color: agency.brandColor };
      this.mail.sendInBackground(
        agency.id,
        contractEmail({ message, locale, brand, to: person.email, url }),
      );
    }
  }
}

/** Each person once, without whoever did it. */
function distinct(people: readonly Person[], except?: UserRow): UserRow[] {
  const byId = new Map(people.flatMap((person) => (person ? [[person.id, person] as const] : [])));
  if (except) byId.delete(except.id);
  return [...byId.values()];
}
