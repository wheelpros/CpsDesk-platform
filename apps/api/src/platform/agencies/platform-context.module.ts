import { Module, type DynamicModule } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config";
import { AccountTokensRepository } from "../../core/auth/account-tokens/account-tokens.repository";
import { InvitationMailer } from "../../core/auth/account-tokens/invitation/invitation.mailer";
import { InvitationService } from "../../core/auth/account-tokens/invitation/invitation.service";
import { SessionsRepository } from "../../core/auth/sessions/sessions.repository";
import { SecurityMailer } from "../../core/auth/security-emails/security-mailer";
import { TwoStepResetService } from "../../core/auth/two-step/manage/two-step-reset.service";
import { TwoStepSettingsRepository } from "../../core/auth/two-step/two-step-settings.repository";
import { DatabaseModule } from "../../core/database/database.module";
import { MailModule } from "../../core/mail/mail.module";
import type { Mailer } from "../../core/mail/mailer";

/** Just enough of the API to let a Director in, without starting the API. */
@Module({})
export class PlatformContextModule {
  static forConfig(config: AppConfig, mailer: Mailer): DynamicModule {
    return {
      module: PlatformContextModule,
      global: true,
      imports: [DatabaseModule, MailModule.register(mailer)],
      providers: [
        { provide: APP_CONFIG, useValue: config },
        AccountTokensRepository,
        SessionsRepository,
        InvitationMailer,
        InvitationService,
        TwoStepSettingsRepository,
        SecurityMailer,
        TwoStepResetService,
      ],
      exports: [APP_CONFIG],
    };
  }
}
