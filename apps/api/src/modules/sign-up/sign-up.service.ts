import { Injectable, Logger } from "@nestjs/common";
import type { SignUp } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { hashPassword } from "../../core/auth/password";
import { SessionsRepository } from "../../core/auth/sessions/sessions.repository";
import { AudienceService } from "../notifications/audience/audience.service";
import { NotificationRecorder } from "../notifications/record/notification-recorder";
import { SignUpRepository } from "./sign-up.repository";

@Injectable()
export class SignUpService {
  private readonly logger = new Logger(SignUpService.name);

  constructor(
    private readonly requests: SignUpRepository,
    private readonly accounts: SessionsRepository,
    private readonly audience: AudienceService,
    private readonly notifications: NotificationRecorder,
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
    const id = await this.requests.addPending(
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
    if (!id) return;
    // Not awaited: a new request must take as long to answer as a known address.
    this.tellApprovers(agencyId, id, input).catch((error: unknown) =>
      this.logger.warn({ err: error }, "Approvers could not be told about a sign-up"),
    );
  }

  private async tellApprovers(agencyId: string, id: string, input: SignUp): Promise<void> {
    await this.notifications.notify(agencyId, {
      type: "clients.sign_up_waiting",
      targetId: id,
      params: { name: input.name, company: input.company },
      recipientIds: await this.audience.staffWith(agencyId, "clients.approve"),
    });
  }
}
