import { chatSummarySchema, currentUserSchema } from "@cpsdesk/contracts";
import { expect, it } from "vitest";
import { UnreadDigestService } from "../../../src/modules/messages/digest/unread-digest.service";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { hostOf } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();

async function unreadMessage(subdomain: string, body: string) {
  const { app } = agencies.testApp;
  const call = caller(app, subdomain);
  const client = await signInAs(app, "client", subdomain);
  const manager = await signInAs(app, "account_manager", subdomain);
  const owner = currentUserSchema.parse((await call(client, "GET", "/api/auth/me")).json());
  const staff = currentUserSchema.parse((await call(manager, "GET", "/api/auth/me")).json());
  const opened = await call(client, "POST", "/api/messages/chats", {
    kind: "person",
    userId: staff.id,
  });
  expect(opened.statusCode).toBe(201);
  const chat = chatSummarySchema.parse(opened.json());
  const sent = await call(manager, "POST", `/api/messages/chats/${chat.id}/messages`, {
    body,
    replyToId: null,
    link: null,
    clientRef: crypto.randomUUID(),
  });
  expect(sent.statusCode).toBe(201);

  return {
    email: owner.email,
    preview: body,
    url: `https://${hostOf(subdomain)}/messages`,
    job: { agencyId: await agencyIdOf(app, subdomain), userId: owner.id },
    async setEmail(emailUnread: boolean) {
      const saved = await call(client, "PUT", "/api/messages/settings", { emailUnread });
      expect(saved.statusCode).toBe(200);
      expect(saved.json()).toEqual({ emailUnread });
    },
  };
}

it("checks each owner's current delivery choice and sends only their agency's preview and link", async () => {
  const { app, mail, mailSettled } = agencies.testApp;
  const acme = await unreadMessage("acme", "Acme planning notes");
  const beta = await unreadMessage("beta", "Beta design review");
  const worker = app.get(UnreadDigestService);

  // Run the delayed handler deterministically after the messages arrive.
  async function deliver() {
    await worker.send(acme.job);
    await worker.send(beta.job);
    await mailSettled();
  }

  await beta.setEmail(false);
  await deliver();
  expect(mail.sent.map((message) => message.to)).toEqual([acme.email]);

  await beta.setEmail(true);
  await deliver();
  expect(mail.sent.map((message) => message.to)).toEqual([acme.email, beta.email]);

  for (const [recipient, other] of [
    [acme, beta],
    [beta, acme],
  ] as const) {
    const message = mail.lastTo(recipient.email);
    for (const body of [message?.text, message?.html]) {
      expect(body).not.toContain(recipient.preview);
      expect(body).toContain(recipient.url);
      expect(body).not.toContain(other.preview);
      expect(body).not.toContain(other.url);
    }
  }
});
