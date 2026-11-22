import { Injectable } from "@nestjs/common";
import type { SignUp } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { hashPassword } from "../../core/auth/password";
import { SessionsRepository } from "../../core/auth/sessions.repository";
import { SignUpRepository } from "./sign-up.repository";

@Injectable()
export class SignUpService {
  constructor(
    private readonly requests: SignUpRepository,
    private readonly accounts: SessionsRepository,
  ) {}

  /**
   * Records the request for staff to approve. An address that already has an
   * account or an open request gets the same answer as a new one, so the form
   * can't be used to find out who is a client here.
   */
  async request(agencyId: string, input: SignUp, actor: Actor): Promise<void> {
    // Hashed first, whatever happens next, so every answer takes the same time.
    const passwordHash = await hashPassword(input.password);
    if (await this.accounts.findUserByEmail(agencyId, input.email)) return;
    await this.requests.addPending(
      agencyId,
      {
        name: input.name,
        email: input.email,
        companyName: input.company,
        locale: input.locale,
        passwordHash,
      },
      actor,
    );
  }
}
