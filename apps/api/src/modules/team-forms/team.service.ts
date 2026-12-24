import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import {
  teamAudienceOptions,
  teamFormPage,
  teamFormDetail,
  type SendTeamForm,
  type PageQuery,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { StorageService } from "../../core/storage/storage.service";
import { todayIn } from "../../core/time/today-in";
import { NotificationRecorder } from "../notifications/record/notification-recorder";
import { TeamViewers, type TeamViewer } from "./team-viewer";
import { TeamRepository } from "./team.repository";
import { SendRepository } from "./send/send.repository";
import { TeamFormDeletionRepository } from "./send/team-form-deletion.repository";

@Injectable()
export class TeamFormsService {
  constructor(
    private readonly viewers: TeamViewers,
    private readonly forms: TeamRepository,
    private readonly sends: SendRepository,
    private readonly deletion: TeamFormDeletionRepository,
    private readonly notices: NotificationRecorder,
    private readonly storage: StorageService,
  ) {}
  async page(agencyId: string, user: UserRow, query: PageQuery) {
    return this.pageFor(agencyId, await this.viewers.of(agencyId, user), query);
  }
  async pageFor(agencyId: string, viewer: TeamViewer, query: PageQuery) {
    return teamFormPage.parse(await this.forms.page(agencyId, viewer, query));
  }
  async detail(agencyId: string, user: UserRow, id: string) {
    return this.detailFor(agencyId, await this.viewers.of(agencyId, user), id);
  }
  async detailFor(agencyId: string, viewer: TeamViewer, id: string) {
    if (!isUuid(id)) throw notFound();
    return teamFormDetail.parse(await this.forms.open(agencyId, viewer, id));
  }
  async options(agencyId: string, user: UserRow) {
    if (!(await this.viewers.of(agencyId, user)).canSend) throw new ForbiddenException();
    return teamAudienceOptions.parse({ items: await this.sends.options(agencyId, user.id) });
  }
  /** Who would receive it, once everything about the send is allowed. */
  async prepareSend(agency: AgencyRow, user: UserRow, input: SendTeamForm) {
    await this.assertMaySend(agency, user, input);
    return this.sends.recipients(agency.id, user.id, input.audience);
  }
  async send(agency: AgencyRow, user: UserRow, input: SendTeamForm, actor: Actor) {
    await this.assertMaySend(agency, user, input);
    const { id, recipientIds } = await this.sends.send(agency.id, user.id, input, actor);
    // Empty when this repeats an earlier send: those people already have their notice.
    if (recipientIds.length) {
      await this.notices.notify(agency.id, {
        type: "forms.team",
        targetId: id,
        params: { title: input.title },
        recipientIds,
        actorUserId: user.id,
      });
    }
    return this.detail(agency.id, user, id);
  }
  async state(agencyId: string, user: UserRow, id: string, closed: boolean, actor: Actor) {
    if (!isUuid(id)) throw notFound();
    const unused = await this.sends.state(
      agencyId,
      await this.viewers.of(agencyId, user),
      id,
      closed,
      actor,
    );
    await afterCommit(() => this.storage.removeQuietly(unused));
    return this.detail(agencyId, user, id);
  }
  /** By its sender or the Director, answered or not. */
  async delete(agencyId: string, user: UserRow, id: string, answered: number, actor: Actor) {
    if (!isUuid(id)) throw notFound();
    const viewer = await this.viewers.of(agencyId, user);
    const files = await this.deletion.delete(agencyId, viewer, id, answered, actor);
    await afterCommit(() => this.storage.removeQuietly(files));
    await this.notices.targetGone(agencyId, "forms.team", id);
  }
  private async assertMaySend(agency: AgencyRow, user: UserRow, { dueDate }: SendTeamForm) {
    if (!(await this.viewers.of(agency.id, user)).canSend) throw new ForbiddenException();
    if (dueDate && dueDate < todayIn(agency.timeZone, new Date()))
      throw new BadRequestException("Past due date");
  }
}
