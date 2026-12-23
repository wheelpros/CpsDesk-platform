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

export type DeliveryListener = (link: CarriedLink, isDelivered: boolean) => Promise<void>;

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

  sendInBackground(mail: OutgoingMail, link: CarriedLink | null = null): void {
    afterCommit(async () => this.dispatch({ mail, link, failures: 0 })).catch(() =>
      this.logger.error("Email could not be queued"),
    );
  }

  private dispatch(delivery: Delivery) {
    const sending = this.attempt(delivery)
      // Not the error itself: a database error quotes its parameters, such as the link's hash.
      .catch((error: Error) =>
        this.logger.error({ event: "email_handling_failed", error: error.name }),
      )
      .finally(() => this.pending.delete(sending));
    this.pending.add(sending);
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
    const code = (error as { code?: unknown }).code;
    const delay = isPermanentFailure(error) ? null : retryDelay(failures);
    if (delay === null || !this.jobs) {
      this.logger.error(
        { event: "email_undelivered", subject: mail.subject, code },
        "Email could not be sent",
      );
      return;
    }
    this.logger.warn(
      { event: "email_delayed", subject: mail.subject, code, failures: failures + 1 },
      "Email will be tried again",
    );
    await this.jobs.schedule(QUEUE, randomUUID(), { mail, link, failures: failures + 1 }, delay);
  }

  /** Waits for mail already handed over; used at shutdown and by tests. */
  async settled(): Promise<void> {
    await Promise.all(this.pending);
  }

  async onApplicationShutdown(): Promise<void> {
    await this.settled();
  }
}
