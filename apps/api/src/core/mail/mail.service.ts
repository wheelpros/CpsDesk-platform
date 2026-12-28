import { afterCommit } from "@cpsdesk/db";
import { Inject, Injectable, Logger, Optional, type OnModuleInit } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { DelayedJobs } from "../jobs/delayed-jobs";
import { isPermanentFailure, retryDelay } from "./mail-retries";
import { MAILER, type Mailer, type OutgoingMail } from "./mailer";

const QUEUE = "email-retry";

/** The one-time link an email carries, so whoever sent it can be told it didn't arrive. */
export interface CarriedLink {
  agencyId: string;
  tokenHash: string;
}

interface Delivery {
  mail: OutgoingMail;
  link: CarriedLink | null;
  /** How many tries have failed. */
  failures: number;
}

export type MailHold = (agencyId: string) => Promise<boolean>;

export type DeliveryListener = (link: CarriedLink, isDelivered: boolean) => Promise<void>;

const codeOf = (error: unknown) => (error as { code?: unknown } | null)?.code;

/**
 * Sends without holding up the request. Pages that must not reveal whether
 * an address has an account (forgot password) answer in the same time either
 * way, and a mail server outage never fails the action that triggered it.
 *
 * The first try happens here, so an email with a secret in it only waits in
 * the job queue when the mail server didn't take it.
 */
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private readonly pending = new Set<Promise<void>>();
  private readonly listeners: DeliveryListener[] = [];
  private isHeld: MailHold = async () => false;

  constructor(
    @Inject(MAILER) private readonly mailer: Mailer,
    // The command line sends without a queue, and reports a failure itself.
    @Optional() private readonly jobs?: DelayedJobs,
  ) {}

  onModuleInit() {
    this.jobs?.handle<Delivery>(QUEUE, (delivery) => this.attempt(delivery));
  }

  /** Called after every try at an email that carries a link. */
  onDelivery(listener: DeliveryListener): void {
    this.listeners.push(listener);
  }

  /** Keeps the mail of the agencies it picks from ever leaving. */
  holdFor(isHeld: MailHold): void {
    this.isHeld = isHeld;
  }

  sendInBackground(agencyId: string, mail: OutgoingMail, link: CarriedLink | null = null): void {
    afterCommit(async () => this.dispatch(agencyId, { mail, link, failures: 0 })).catch(() =>
      this.logger.error("Email could not be queued"),
    );
  }

  /**
   * For someone who waits to hear whether it went, and has another way if it
   * didn't: it isn't tried again later. False when the mail server didn't take it.
   */
  async sendNow(agencyId: string, mail: OutgoingMail): Promise<boolean> {
    if (await this.isHeld(agencyId)) return true;
    try {
      await this.mailer.send(mail);
      return true;
    } catch (error) {
      this.reportUndelivered(mail, error);
      return false;
    }
  }

  private dispatch(agencyId: string, delivery: Delivery) {
    const sending = this.firstTry(agencyId, delivery)
      // Not the error itself: a database error quotes its parameters, such as the link's hash.
      .catch((error: Error) =>
        this.logger.error({ event: "email_handling_failed", error: error.name }),
      )
      .finally(() => this.pending.delete(sending));
    this.pending.add(sending);
  }

  /** Mail that is held counts as delivered, so the page that asked for it looks as it would anywhere. */
  private async firstTry(agencyId: string, delivery: Delivery): Promise<void> {
    if (!(await this.isHeld(agencyId))) return this.attempt(delivery);
    if (delivery.link) await this.tellListeners(delivery.link, true);
  }

  private async attempt(delivery: Delivery): Promise<void> {
    const error = await this.mailer.send(delivery.mail).then(
      () => null,
      (reason: unknown) => reason ?? new Error("Unknown mail failure"),
    );
    if (delivery.link) await this.tellListeners(delivery.link, error === null);
    if (error !== null) await this.retryLater(delivery, error);
  }

  private async tellListeners(link: CarriedLink, isDelivered: boolean) {
    for (const listener of this.listeners) await listener(link, isDelivered);
  }

  private async retryLater({ mail, link, failures }: Delivery, error: unknown) {
    const delay = isPermanentFailure(error) ? null : retryDelay(failures);
    if (delay === null || !this.jobs) return this.reportUndelivered(mail, error);
    this.logger.warn(
      {
        event: "email_delayed",
        subject: mail.subject,
        code: codeOf(error),
        failures: failures + 1,
      },
      "Email will be tried again",
    );
    await this.jobs.schedule(QUEUE, randomUUID(), { mail, link, failures: failures + 1 }, delay);
  }

  private reportUndelivered({ subject }: OutgoingMail, error: unknown) {
    this.logger.error(
      { event: "email_undelivered", subject, code: codeOf(error) },
      "Email could not be sent",
    );
  }

  /** Waits for mail already handed over; used at shutdown and by tests. */
  async settled(): Promise<void> {
    await Promise.all(this.pending);
  }

  async onApplicationShutdown(): Promise<void> {
    await this.settled();
  }
}
