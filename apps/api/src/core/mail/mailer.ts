import nodemailer, { type Transporter } from "nodemailer";
import type { Locale } from "@cpsdesk/contracts";
import type { AppConfig } from "../../config";

export interface OutgoingMail {
  /** Shown as the sender's name: the agency's, so people know who wrote. */
  fromName: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  locale: Locale;
  /** Calendar invites, mostly. Kept small: they travel inside the message. */
  attachments?: MailAttachment[];
}

export interface MailAttachment {
  filename: string;
  content: string;
  contentType: string;
}

/** Where mail goes. SMTP in every environment; tests may pass a recorder. */
export interface Mailer {
  send(mail: OutgoingMail): Promise<void>;
}

export const MAILER = Symbol("MAILER");

/** The library waits two minutes, longer than a page that waits for the answer can. */
const CONNECT_TIMEOUT_MS = 20_000;

export class SmtpMailer implements Mailer {
  private readonly transport: Transporter;

  constructor(private readonly config: AppConfig) {
    this.transport = nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      secure: config.SMTP_SECURE && config.SMTP_PORT === 465,
      requireTLS: config.SMTP_SECURE && config.SMTP_PORT !== 465,
      connectionTimeout: CONNECT_TIMEOUT_MS,
      auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASSWORD } : undefined,
    });
  }

  async send(mail: OutgoingMail): Promise<void> {
    await this.transport.sendMail({
      from: { name: mail.fromName, address: this.config.MAIL_FROM },
      to: mail.to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      headers: { "Content-Language": mail.locale },
      attachments: mail.attachments,
    });
  }
}
