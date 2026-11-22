/*
 * The real SMTP path against Mailpit, the same server local development uses.
 */
import { GenericContainer, Wait, type StartedTestContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config";
import { SmtpMailer } from "../../src/core/mail/mailer";

let mailpit: StartedTestContainer;
let apiUrl: string;

beforeAll(async () => {
  mailpit = await new GenericContainer("axllent/mailpit:v1.33.0")
    .withExposedPorts(1025, 8025)
    .withWaitStrategy(Wait.forHttp("/livez", 8025))
    .start();
  apiUrl = `http://${mailpit.getHost()}:${mailpit.getMappedPort(8025)}/api/v1`;
});

afterAll(async () => {
  await mailpit?.stop();
});

describe("SmtpMailer", () => {
  it("delivers with the agency as the sender's name and both bodies", async () => {
    const config = loadConfig({
      DATABASE_URL: "postgres://unused@localhost/unused",
      BASE_DOMAIN: "cpsdesk.test",
      SMTP_HOST: mailpit.getHost(),
      SMTP_PORT: String(mailpit.getMappedPort(1025)),
      MAIL_FROM: "no-reply@cpsdesk.test",
    });
    await new SmtpMailer(config).send({
      fromName: "استوديو بيتا",
      to: "client@beta.test",
      subject: "إعادة تعيين كلمة المرور",
      html: "<p>مرحبًا</p>",
      text: "مرحبًا",
      locale: "ar",
    });

    const list = (await (await fetch(`${apiUrl}/messages`)).json()) as {
      messages: { ID: string }[];
    };
    const message = (await (await fetch(`${apiUrl}/message/${list.messages[0]!.ID}`)).json()) as {
      From: unknown;
      To: { Address: string }[];
      Subject: string;
      Text: string;
      HTML: string;
    };
    expect(message.From).toEqual({ Name: "استوديو بيتا", Address: "no-reply@cpsdesk.test" });
    expect(message.To[0]!.Address).toBe("client@beta.test");
    expect(message.Subject).toBe("إعادة تعيين كلمة المرور");
    expect(message.Text.trim()).toBe("مرحبًا");
    expect(message.HTML).toContain("<p>مرحبًا</p>");
  });
});
