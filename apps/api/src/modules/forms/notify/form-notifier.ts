import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { MailService } from "../../../core/mail/mail.service";
import { PermissionService } from "../../../core/permissions/permission.service";
import { formEmail, type FormEvent } from "./form.email";
import { FormRecipientsRepository } from "./form-recipients.repository";

/**
 * Emails about forms until the notifications centre exists. Each carries the
 * form's title and a link, never a question or an answer, and nobody gets
 * two about one event.
 */
@Injectable()
export class FormNotifier {
  constructor(
    private readonly people: FormRecipientsRepository,
    private readonly permissions: PermissionService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** The reviewers, except whoever sent it for review. */
  async needsReview(agency: AgencyRow, formId: string, actorUserId: string): Promise<void> {
    const found = await this.people.peopleOf(agency.id, formId);
    if (!found) return;
    const staff = await this.people.activeStaff(agency.id);
    const reviewers = await this.permissions.holders(agency.id, staff, "forms.review");
    this.send(agency, "needs_review", found.title, `/forms?open=${formId}`, reviewers, actorUserId);
  }

  /** The client's people, when a form reaches them or one they have changes. */
  async released(agency: AgencyRow, formId: string, how: "new" | "updated"): Promise<void> {
    const found = await this.people.peopleOf(agency.id, formId);
    if (!found) return;
    const event = how === "new" ? "released" : "changed";
    this.send(agency, event, found.title, `/forms/${formId}/answer`, found.clientPeople, null);
  }

  /** The author, unless they made the decision themselves. */
  async decided(
    agency: AgencyRow,
    formId: string,
    event: "approved" | "returned",
    actorUserId: string,
  ): Promise<void> {
    const found = await this.people.peopleOf(agency.id, formId);
    if (!found) return;
    this.send(agency, event, found.title, `/forms?open=${formId}`, [found.author], actorUserId);
  }

  /** The author and the Director. */
  async answered(agency: AgencyRow, formId: string): Promise<void> {
    const found = await this.people.peopleOf(agency.id, formId);
    if (!found) return;
    const to = [found.author, found.director];
    this.send(agency, "answered", found.title, `/forms?open=${formId}`, to, null);
  }

  private send(
    agency: AgencyRow,
    event: FormEvent,
    title: string,
    path: string,
    to: readonly (UserRow | null)[],
    exceptUserId: string | null,
  ): void {
    const people = new Map(to.flatMap((person) => (person ? [[person.id, person] as const] : [])));
    for (const person of people.values()) {
      if (person.id === exceptUserId) continue;
      const locale = person.locale ?? agency.defaultLocale;
      this.mail.sendInBackground(
        formEmail({
          event,
          locale,
          brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
          to: person.email,
          title,
          url: webUrlOf(this.config, agency.subdomain, path),
        }),
      );
    }
  }
}
