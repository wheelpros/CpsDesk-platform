import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import { CLIENT_TEAMMATE_LIMIT, type InviteTeammate, type MyTeam } from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { InvitationMailer } from "../../../core/auth/account-tokens/invitation/invitation.mailer";
import { TEAMMATE_INVITATION_DAYS } from "../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import { photoUrlOf } from "../../photos/photo-url";
import { ApprovalHandoverNotifier } from "./approval-handover.notifier";
import { ClientTeamInvitesRepository } from "./client-team-invites.repository";
import { ClientTeamRepository, type TeamSnapshot } from "./client-team.repository";

const TEAM_FULL = `A team can have ${CLIENT_TEAMMATE_LIMIT} teammates. Remove someone or revoke an invitation to add another.`;

/** A client's own team, which only the company's owner sees and changes. */
@Injectable()
export class ClientTeamService {
  constructor(
    private readonly teams: ClientTeamRepository,
    private readonly invites: ClientTeamInvitesRepository,
    private readonly mailer: InvitationMailer,
    private readonly handover: ApprovalHandoverNotifier,
  ) {}

  async team(agencyId: string, user: UserRow): Promise<MyTeam> {
    return toContract(await this.ownedTeam(agencyId, user), user);
  }

  async invite(
    agency: AgencyRow,
    owner: UserRow,
    input: InviteTeammate,
    actor: Actor,
  ): Promise<MyTeam> {
    const accountId = await this.ownedAccount(agency.id, owner);
    const outcome = await this.invites.invite(agency.id, accountId, input, actor);
    if (outcome.kind === "full") throw new ConflictException(TEAM_FULL);
    if (outcome.kind === "email_taken") {
      throw new ConflictException("That email already has an account here, so it can't be invited");
    }
    await afterCommit(async () => this.sendLink(agency, owner, input.email, outcome.token));
    return this.team(agency.id, owner);
  }

  async resend(agency: AgencyRow, owner: UserRow, inviteId: string, actor: Actor): Promise<MyTeam> {
    const accountId = await this.ownedAccount(agency.id, owner);
    if (!isUuid(inviteId)) throw notFound();
    const outcome = await this.invites.resend(agency.id, accountId, inviteId, actor);
    if (outcome.kind === "gone") throw notFound();
    if (outcome.kind === "full") throw new ConflictException(TEAM_FULL);
    await afterCommit(async () => this.sendLink(agency, owner, outcome.email, outcome.token));
    return this.team(agency.id, owner);
  }

  async revoke(agencyId: string, owner: UserRow, inviteId: string, actor: Actor): Promise<MyTeam> {
    const accountId = await this.ownedAccount(agencyId, owner);
    if (!isUuid(inviteId) || !(await this.teams.revoke(agencyId, accountId, inviteId, actor))) {
      throw notFound();
    }
    return this.team(agencyId, owner);
  }

  async remove(agencyId: string, owner: UserRow, personId: string, actor: Actor): Promise<MyTeam> {
    const accountId = await this.ownedAccount(agencyId, owner);
    if (!isUuid(personId)) throw notFound();
    const removed = await this.teams.removeTeammate(agencyId, accountId, personId, actor);
    if (!removed) throw notFound();
    await this.handover.handedOver(agencyId, removed);
    return this.team(agencyId, owner);
  }

  private async ownedAccount(agencyId: string, user: UserRow): Promise<string> {
    await this.ownedTeam(agencyId, user);
    return accountOf(user);
  }

  private async ownedTeam(agencyId: string, user: UserRow): Promise<TeamSnapshot> {
    const team = await this.teams.snapshot(agencyId, accountOf(user));
    if (team.ownerUserId !== user.id) {
      throw new ForbiddenException("Only the account owner can open the team");
    }
    return team;
  }

  private sendLink(agency: AgencyRow, owner: UserRow, email: string, token: string) {
    this.mailer.send(agency, {
      to: { email, name: email, locale: owner.locale },
      inviter: owner.name,
      token,
      days: TEAMMATE_INVITATION_DAYS,
    });
  }
}

/** Staff have no client team. */
function accountOf(user: UserRow): string {
  if (user.kind !== "client" || !user.clientAccountId) {
    throw new ForbiddenException("Only clients have a team here");
  }
  return user.clientAccountId;
}

function toContract(snapshot: TeamSnapshot, viewer: UserRow): MyTeam {
  const joined = snapshot.people.filter((p) => p.status === "active");
  const waiting = snapshot.people.filter((p) => p.status !== "active");
  const isOwner = (id: string) => id === snapshot.ownerUserId;
  return {
    people: joined
      .sort((a, b) => Number(isOwner(b.user.id)) - Number(isOwner(a.user.id)))
      .map(({ user, photoSha256 }) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        jobTitle: user.jobTitle,
        isOwner: isOwner(user.id),
        isYou: user.id === viewer.id,
        photoUrl: photoUrlOf(user.id, photoSha256),
        joinedAt: user.createdAt.toISOString(),
      })),
    invites: waiting.map(({ user, status, emailFailed, sentAt }) => ({
      id: user.id,
      email: user.email,
      jobTitle: user.jobTitle,
      sentAt: (sentAt ?? user.createdAt).toISOString(),
      expired: status === "expired",
      emailFailed,
    })),
    seatsUsed: snapshot.seatsUsed,
    seatLimit: CLIENT_TEAMMATE_LIMIT,
  };
}
