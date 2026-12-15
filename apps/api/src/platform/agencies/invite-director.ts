import { NestFactory } from "@nestjs/core";
import { agencyBySubdomain, PLATFORM, type Db } from "@cpsdesk/db";
import type { AppConfig } from "../../config";
import { InvitationService } from "../../core/auth/account-tokens/invitation/invitation.service";
import { DB } from "../../core/database/database.module";
import { MailService } from "../../core/mail/mail.service";
import { SmtpMailer, type Mailer } from "../../core/mail/mailer";
import { PlatformContextModule } from "./platform-context.module";
import { WatchedMailer } from "./watched-mailer";

/**
 * Sends the Director's invitation through the API's own service and role, and
 * says whether the mail server took it. Finding the agency by its subdomain as
 * that role also proves its address resolves.
 */
export async function inviteDirector(
  config: AppConfig,
  director: { subdomain: string; email: string },
  mailer: Mailer = new SmtpMailer(config),
): Promise<"sent" | "failed"> {
  const watched = new WatchedMailer(mailer);
  const context = await NestFactory.createApplicationContext(
    PlatformContextModule.forConfig(config, watched),
    { logger: ["error", "warn"] },
  );
  try {
    const agency = await agencyBySubdomain(context.get<Db>(DB), director.subdomain);
    if (!agency) throw new Error(`The agency "${director.subdomain}" doesn't resolve.`);
    await context.get(InvitationService).send(agency, { email: director.email }, null, PLATFORM);
    await context.get(MailService).settled();
  } finally {
    await context.close();
  }
  return watched.hasFailed ? "failed" : "sent";
}
