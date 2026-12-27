import { Inject, Injectable, Logger } from "@nestjs/common";
import type { SignUp } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { APP_CONFIG, takesSignUps, type AppConfig } from "../../config";
import { evenAnswer } from "../../core/auth/even-answer";
import { SessionsRepository } from "../../core/auth/sessions/sessions.repository";
import { notFound } from "../../core/http/not-found";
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
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * Records the request for staff to approve. An address that already has an
   * account or an open request gets the same answer as a new one, so the form
   * can't be used to find out who is a client here.
   */
  request(agencyId: string, input: SignUp, actor: Actor): Promise<void> {
    if (!takesSignUps(this.config)) throw notFound();
    return evenAnswer(this.record(agencyId, input, actor));
  }

  /** Only for someone who proved the address is theirs: it tells whether it has asked before. */
  isWaiting(agencyId: string, email: string): Promise<boolean> {
    return this.requests.hasPending(agencyId, email);
  }

  private async record(agencyId: string, input: SignUp, actor: Actor): Promise<void> {
    if (await this.accounts.findUserByEmail(agencyId, input.email)) return;
    const id = await this.requests.addPending(
      agencyId,
      {
        name: input.name,
        email: input.email,
        companyName: input.company,
        locale: input.locale,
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
