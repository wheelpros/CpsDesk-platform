import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { MailService } from "../../../core/mail/mail.service";
import { PermissionService } from "../../../core/permissions/permission.service";
import { PreferencesService } from "../../notifications/preferences/preferences.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { formEmail, type FormEvent } from "./form.email";
import { FormRecipientsRepository } from "./form-recipients.repository";

interface FormNotice {
  event: FormEvent;
  formId: string;
  title: string;
  path: string;
  to: readonly (UserRow | null)[];
  actor: UserRow | null;
}

/**
 * Tells people about forms: a notification, and an email for those who
 * want forms by email. Each carries the form's title and a link, never a
 * question or an answer, and nobody hears twice about one event.
 */
@Injectable()
export class FormNotifier {
  constructor(
    private readonly people: FormRecipientsRepository,
    private readonly permissions: PermissionService,
    private readonly notifications: NotificationRecorder,
    private readonly preferences: PreferencesService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async reviewAudience(agencyId: string, id: string, release: boolean) {
    const people = await this.people.peopleOf(agencyId, id);
    if (!people) return [];
    const to = release ? [...people.clientPeople, people.author] : [people.author];
    return to
      .flatMap((p) => (p ? [{ id: p.id, email: p.email }] : []))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  /** The reviewers, except whoever sent it for review. */
  async needsReview(agency: AgencyRow, formId: string, actor: UserRow): Promise<void> {
    const found = await this.people.peopleOf(agency.id, formId);
    if (!found) return;
    const staff = await this.people.activeStaff(agency.id);
    const reviewers = await this.permissions.holders(agency.id, staff, "forms.review");
    const path = `/forms?open=${formId}`;
    await this.send(agency, {
      event: "needs_review",
      formId,
      title: found.title,
      path,
      to: reviewers,
      actor,
    });
  }

  /** The client's people, when a form reaches them or one they have changes. */
  async released(agency: AgencyRow, formId: string, how: "new" | "updated"): Promise<void> {
    const found = await this.people.peopleOf(agency.id, formId);
    if (!found) return;
    const event = how === "new" ? "released" : "changed";
    const path = `/forms/${formId}/answer`;
    await this.send(agency, {
      event,
      formId,
      title: found.title,
      path,
      to: found.clientPeople,
      actor: null,
    });
  }

  /** The author, unless they made the decision themselves. */
  async decided(
    agency: AgencyRow,
    formId: string,
    event: "approved" | "returned",
    actor: UserRow,
  ): Promise<void> {
    const found = await this.people.peopleOf(agency.id, formId);
    if (!found) return;
    const path = `/forms?open=${formId}`;
    await this.send(agency, { event, formId, title: found.title, path, to: [found.author], actor });
  }

  /** The author and the Director. */
  async answered(agency: AgencyRow, formId: string, by: UserRow): Promise<void> {
    const found = await this.people.peopleOf(agency.id, formId);
    if (!found) return;
    const to = [found.author, found.director];
    const path = `/forms?open=${formId}`;
    await this.send(agency, { event: "answered", formId, title: found.title, path, to, actor: by });
  }

  /** Earlier notices about it stay, without a link. */
  deleted(agencyId: string, formId: string): Promise<void> {
    return this.notifications.targetGone(agencyId, "forms.released", formId);
  }

  private async send(agency: AgencyRow, notice: FormNotice): Promise<void> {
    const people = new Map(
      notice.to.flatMap((person) => (person ? [[person.id, person] as const] : [])),
    );
    if (notice.actor) people.delete(notice.actor.id);
    await this.notifications.notify(agency.id, {
      type: `forms.${notice.event}`,
      targetId: notice.formId,
      params: { title: notice.title, actor: notice.actor?.name ?? "" },
      recipientIds: [...people.keys()],
      groupKey: notice.event === "answered" ? `forms.answered:${notice.formId}` : undefined,
    });
    const emailed = await this.preferences.wantingEmail(agency.id, [...people.values()], "forms");
    for (const person of emailed) this.email(agency, notice, person);
  }

  private email(agency: AgencyRow, notice: FormNotice, person: UserRow): void {
    const locale = person.locale ?? agency.defaultLocale;
    this.mail.sendInBackground(
      agency.id,
      formEmail({
        event: notice.event,
        locale,
        brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
        to: person.email,
        title: notice.title,
        url: webUrlOf(this.config, agency.subdomain, notice.path),
      }),
    );
  }
}
