import type { Mailer, OutgoingMail } from "../../core/mail/mailer";

/** Remembers whether a message failed: MailService only logs that, and opening an agency must report it. */
export class WatchedMailer implements Mailer {
  hasFailed = false;

  constructor(private readonly mailer: Mailer) {}

  async send(mail: OutgoingMail): Promise<void> {
    try {
      await this.mailer.send(mail);
    } catch (error) {
      this.hasFailed = true;
      throw error;
    }
  }
}
