import { afterCommit } from "@cpsdesk/db";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { MAILER, type Mailer, type OutgoingMail } from "./mailer";

/**
 * Sends without holding up the request. Pages that must not reveal whether
 * an address has an account (forgot password) answer in the same time either
 * way, and a mail server outage never fails the action that triggered it.
 * Background jobs with retries will replace this.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly pending = new Set<Promise<void>>();

  constructor(@Inject(MAILER) private readonly mailer: Mailer) {}

  sendInBackground(mail: OutgoingMail): void {
    afterCommit(async () => this.dispatch(mail)).catch(() =>
      this.logger.error("Email could not be queued"),
    );
  }
  private dispatch(mail: OutgoingMail) {
    const sending = this.mailer
      .send(mail)
      .catch((error: unknown) =>
        this.logger.error({ err: error, subject: mail.subject }, "Email could not be sent"),
      )
      .finally(() => this.pending.delete(sending));
    this.pending.add(sending);
  }

  /** Waits for mail already handed over; used at shutdown and by tests. */
  async settled(): Promise<void> {
    await Promise.all(this.pending);
  }

  async onApplicationShutdown(): Promise<void> {
    await this.settled();
  }
}
