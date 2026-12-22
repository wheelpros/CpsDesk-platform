import { Injectable } from "@nestjs/common";
import type { ClientMember, ClientPage, ClientProfile, PageQuery } from "@cpsdesk/contracts";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { pageFrom } from "../../core/http/paging";
import { PermissionService } from "../../core/permissions/permission.service";
import { companyLogoUrlOf } from "../photos/company-logo-url";
import { photoUrlOf } from "../photos/photo-url";
import { ClientDetailsRepository } from "./details/client-details.repository";
import { memberOf, membersOf } from "./client-members";
import { ClientScopeService, type ClientScope } from "./client-scope";
import { ClientsRepository, type ClientRecord } from "./clients.repository";

/** Finding clients: the list, one profile, and the visibility check every other service uses. */
@Injectable()
export class ClientsService {
  constructor(
    private readonly clients: ClientsRepository,
    private readonly details: ClientDetailsRepository,
    private readonly scopes: ClientScopeService,
    private readonly permissions: PermissionService,
  ) {}

  async page(agencyId: string, viewer: UserRow, query: PageQuery): Promise<ClientPage> {
    const scope = await this.scopes.of(agencyId, viewer);
    const { rows, total } = await this.clients.page(agencyId, scope, query);
    const items = rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
    return pageFrom(items, total, query.page);
  }

  async profile(agencyId: string, viewer: UserRow, id: string): Promise<ClientProfile> {
    const record = await this.visible(agencyId, viewer, id);
    const keepsNotes = await this.permissions.can(agencyId, viewer, "clients.edit");
    const note = keepsNotes
      ? await this.details.noteOf(agencyId, record.account.id, viewer.id)
      : null;
    return toProfile(record, note, viewer.role === DIRECTOR_ROLE);
  }

  /** Who staff can meet or ask at a client. */
  async members(agencyId: string, viewer: UserRow, id: string): Promise<ClientMember[]> {
    return this.membersWithin(agencyId, await this.scopes.of(agencyId, viewer), id);
  }

  async membersWithin(agencyId: string, scope: ClientScope, id: string): Promise<ClientMember[]> {
    return membersOf(await this.within(agencyId, scope, id));
  }

  /** Who at the client is asked for an approval: the member chosen, otherwise the owner. */
  async approver(agencyId: string, id: string, memberId: string | null): Promise<string | null> {
    return (await this.askedPerson(agencyId, id, memberId))?.id ?? null;
  }

  /** As approver(), with their name. */
  async askedPerson(agencyId: string, id: string, memberId: string | null) {
    const client = await this.within(agencyId, { viewerId: "", seesAll: true }, id);
    const person = memberId ? memberOf(client, memberId) : client.owner?.user;
    return person ? { id: person.id, name: person.name } : null;
  }

  /** The client, if the viewer may see it. Otherwise the same 404 as a missing one. */
  async visible(agencyId: string, viewer: UserRow, id: string): Promise<ClientRecord> {
    return this.within(agencyId, await this.scopes.of(agencyId, viewer), id);
  }

  private async within(agencyId: string, scope: ClientScope, id: string): Promise<ClientRecord> {
    if (!isUuid(id)) throw notFound();
    const record = await this.clients.findVisible(agencyId, id, scope);
    if (!record) throw notFound();
    return record;
  }
}

function toProfile(
  { account, logoSha256, owner, people }: ClientRecord,
  note: string | null,
  isDirector: boolean,
): ClientProfile {
  const isOwner = (id: string) => id === owner?.user.id;
  const ordered = [...people].sort(
    (a, b) => Number(isOwner(b.user.id)) - Number(isOwner(a.user.id)),
  );
  return {
    id: account.id,
    name: account.name,
    createdAt: account.createdAt.toISOString(),
    legalName: account.legalName,
    phone: account.phone,
    whatsapp: account.whatsapp,
    website: account.website,
    description: account.description,
    logoUrl: companyLogoUrlOf(account.id, logoSha256),
    owner: owner && {
      id: owner.user.id,
      name: owner.user.name,
      email: owner.user.email,
      photoUrl: photoUrlOf(owner.user.id, owner.photoSha256),
    },
    people: ordered.map(({ user, status, emailFailed, hasTwoStep, photoSha256 }) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      jobTitle: user.jobTitle,
      isOwner: isOwner(user.id),
      photoUrl: photoUrlOf(user.id, photoSha256),
      status,
      emailFailed,
      canResetTwoStep: isDirector && hasTwoStep,
      joinedAt: user.createdAt.toISOString(),
    })),
    note,
  };
}
