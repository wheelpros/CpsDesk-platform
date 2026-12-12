import type { Mailer } from "../core/mail/mailer";

/** The showcase's people have made-up addresses: nothing it does is emailed. */
export class SilentMailer implements Mailer {
  async send(): Promise<void> {}
}
