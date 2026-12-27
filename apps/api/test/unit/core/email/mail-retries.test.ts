import { describe, expect, it, vi } from "vitest";
import { DelayedJobs, type JobHandler } from "../../../../src/core/jobs/delayed-jobs";
import { MailService } from "../../../../src/core/mail/mail.service";
import type { OutgoingMail } from "../../../../src/core/mail/mailer";

const mail: OutgoingMail = {
  fromName: "Acme",
  to: "a@b.test",
  subject: "Hello",
  html: "",
  text: "",
  locale: "en",
};
const link = { agencyId: "agency", tokenHash: "hash" };

/** Holds jobs until the test runs them, and remembers how long each was to wait. */
class ManualJobs extends DelayedJobs {
  readonly delays: number[] = [];
  private waiting: object[] = [];
  private handler?: JobHandler<object>;

  async schedule<T extends object>(_queue: string, _id: string, data: T, delayMs: number) {
    this.delays.push(delayMs);
    this.waiting.push(data);
  }
  handle<T>(_queue: string, handler: JobHandler<T>) {
    this.handler = handler as JobHandler<object>;
  }
  async runAll() {
    while (this.waiting.length) await this.handler!(this.waiting.shift()!);
  }
}

function serviceWith(send: (mail: OutgoingMail) => Promise<void>) {
  const jobs = new ManualJobs();
  const service = new MailService({ send }, jobs);
  const outcomes: boolean[] = [];
  service.onModuleInit();
  service.onDelivery(async (_, isDelivered) => void outcomes.push(isDelivered));
  return { jobs, service, outcomes };
}

const refused = (fields: object) => Object.assign(new Error("refused"), fields);

describe("an email the mail server doesn't take", () => {
  it("is tried again later, and reported once it gets through", async () => {
    const send = vi.fn().mockRejectedValueOnce(refused({ code: "ECONNREFUSED" }));
    const { jobs, service, outcomes } = serviceWith(send.mockResolvedValue(undefined));
    service.sendInBackground(link.agencyId, mail, link);
    await vi.waitFor(() => expect(jobs.delays).toEqual([30_000]));
    await jobs.runAll();
    expect(send).toHaveBeenCalledTimes(2);
    expect(outcomes).toEqual([false, true]);
  });

  it("is given up after the last retry, each one waiting longer", async () => {
    const send = vi.fn().mockRejectedValue(refused({ code: "ETIMEDOUT" }));
    const { jobs, service } = serviceWith(send);
    service.sendInBackground(link.agencyId, mail);
    await vi.waitFor(() => expect(jobs.delays).toHaveLength(1));
    await jobs.runAll();
    expect(send).toHaveBeenCalledTimes(5);
    expect(jobs.delays).toEqual([...jobs.delays].sort((a, b) => a - b));
  });

  it("is not tried again when the server refused it for good", async () => {
    const send = vi.fn().mockRejectedValue(refused({ code: "EENVELOPE", responseCode: 550 }));
    const { jobs, service, outcomes } = serviceWith(send);
    service.sendInBackground(link.agencyId, mail, link);
    await vi.waitFor(() => expect(outcomes).toEqual([false]));
    await service.settled();
    expect(jobs.delays).toEqual([]);
  });

  it("is tried again when only our own login was refused", async () => {
    const send = vi.fn().mockRejectedValue(refused({ code: "EAUTH", responseCode: 535 }));
    const { jobs, service } = serviceWith(send);
    service.sendInBackground(link.agencyId, mail);
    await vi.waitFor(() => expect(jobs.delays).toHaveLength(1));
  });
});
