import { Injectable, NotFoundException } from "@nestjs/common";
import type { StaffPrincipal } from "../access/principal";
import { ConfirmationRepository } from "../changes/confirmation.repository";

/** The client person behind a connection, as the portal's own services take them. */
@Injectable()
export class ClientPersonService {
  constructor(private readonly people: ConfirmationRepository) {}

  async of(p: StaffPrincipal) {
    if (!p.clientAccountId) throw new NotFoundException();
    const user = await this.people.person(p.agencyId, p.userId, p.clientAccountId);
    if (!user?.clientAccountId) throw new NotFoundException();
    return { ...user, clientAccountId: user.clientAccountId };
  }
}
