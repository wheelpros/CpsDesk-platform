import { NestFactory } from "@nestjs/core";
import { agencyBySubdomain, PLATFORM, type Db } from "@cpsdesk/db";
import type { AppConfig } from "../../config";
import { SessionsRepository } from "../../core/auth/sessions/sessions.repository";
import { TwoStepResetService } from "../../core/auth/two-step/manage/two-step-reset.service";
import { DB } from "../../core/database/database.module";
import { MailService } from "../../core/mail/mail.service";
import { SmtpMailer, type Mailer } from "../../core/mail/mailer";
import { PlatformContextModule } from "./platform-context.module";

/**
 * For a Director who lost their phone and their recovery codes: nobody in the
 * agency can reset them. Ends in an error when there is nothing to reset.
 */
export async function resetTwoStep(
  config: AppConfig,
  person: { subdomain: string; email: string },
  mailer: Mailer = new SmtpMailer(config),
): Promise<void> {
  const context = await NestFactory.createApplicationContext(
    PlatformContextModule.forConfig(config, mailer),
    { logger: ["error", "warn"] },
  );
  try {
    const agency = await agencyBySubdomain(context.get<Db>(DB), person.subdomain);
    if (!agency) throw new Error(`The agency "${person.subdomain}" doesn't resolve.`);
    const user = await context.get(SessionsRepository).findUserByEmail(agency.id, person.email);
    const wasReset =
      user && (await context.get(TwoStepResetService).tryReset(agency, user.id, PLATFORM));
    if (!wasReset)
      throw new Error(`${person.email} has no two-step sign-in at ${person.subdomain}.`);
    await context.get(MailService).settled();
  } finally {
    await context.close();
  }
}
