import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { FormWritesRepository } from "../build/form-writes.repository";
import { FormsRepository } from "../build/forms.repository";
import { FormsViewerService } from "../forms-viewer";
import { FormNotifier } from "../notify/form-notifier";

/** The check before a client sees a form: release it, or send it back with a note. */
@Injectable()
export class FormReviewService {
  constructor(
    private readonly viewers: FormsViewerService,
    private readonly forms: FormsRepository,
    private readonly writes: FormWritesRepository,
    private readonly notifier: FormNotifier,
  ) {}

  async approve(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    version: number,
    actor: Actor,
  ): Promise<void> {
    const form = await this.reviewable(agency.id, user, id);
    await this.writes.decide(agency.id, id, version, { status: "with_client", note: null }, actor);
    await this.notifier.released(agency, id, form.released ? "updated" : "new");
    await this.notifier.decided(agency, id, "approved", user);
  }

  async sendBack(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: { version: number; note: string },
    actor: Actor,
  ): Promise<void> {
    await this.reviewable(agency.id, user, id);
    const decision = { status: "returned", note: input.note } as const;
    await this.writes.decide(agency.id, id, input.version, decision, actor);
    await this.notifier.decided(agency, id, "returned", user);
  }

  private async reviewable(agencyId: string, user: UserRow, id: string) {
    const viewer = await this.viewers.staff(agencyId, user);
    const form = isUuid(id) ? await this.forms.find(agencyId, viewer, id) : null;
    if (!form) throw notFound();
    if (!viewer.reviews) throw new ForbiddenException("You can't do that with this form");
    return form;
  }
}
