import { Global, Module, type DynamicModule } from "@nestjs/common";
import { AccountTokensRepository } from "./account-tokens/account-tokens.repository";
import { EmailChangeController } from "./account-tokens/email-change/email-change.controller";
import { EmailChangeRepository } from "./account-tokens/email-change/email-change.repository";
import { EmailChangeService } from "./account-tokens/email-change/email-change.service";
import { InvitationController } from "./account-tokens/invitation/invitation.controller";
import { InvitationDeliveryRepository } from "./account-tokens/invitation/invitation-delivery.repository";
import { InvitationMailer } from "./account-tokens/invitation/invitation.mailer";
import { InvitationService } from "./account-tokens/invitation/invitation.service";
import { PasswordResetController } from "./account-tokens/password-reset/password-reset.controller";
import { PasswordResetService } from "./account-tokens/password-reset/password-reset.service";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import type { IdentityProvider } from "./google/google-identity";
import { GoogleModule } from "./google/google.module";
import { GoogleNewcomersRepository } from "./google/google-newcomers.repository";
import { KnownDevicesRepository } from "./devices/known-devices.repository";
import { SignedInDevicesController } from "./devices/signed-in-devices.controller";
import { SignedInDevicesRepository } from "./devices/signed-in-devices.repository";
import { SignedInDevicesService } from "./devices/signed-in-devices.service";
import { ExpiredRecordsRepository } from "./retention/expired-records.repository";
import { ExpiredRecordsService } from "./retention/expired-records.service";
import { SecurityMailer } from "./security-emails/security-mailer";
import { BrowserSessions } from "./sessions/browser-sessions";
import { SessionService } from "./sessions/session.service";
import { SessionsRepository } from "./sessions/sessions.repository";
import { TwoStepModule } from "./two-step/two-step.module";
import { SignInThrottle } from "./throttle/sign-in-throttle";

@Global()
@Module({})
export class AuthModule {
  static register(identityProvider?: IdentityProvider): DynamicModule {
    return {
      module: AuthModule,
      imports: [GoogleModule.register(identityProvider), TwoStepModule],
      controllers: [
        AuthController,
        SignedInDevicesController,
        PasswordResetController,
        InvitationController,
        EmailChangeController,
      ],
      providers: [
        AuthService,
        SessionService,
        SessionsRepository,
        BrowserSessions,
        KnownDevicesRepository,
        SignInThrottle,
        SecurityMailer,
        ExpiredRecordsService,
        ExpiredRecordsRepository,
        SignedInDevicesService,
        SignedInDevicesRepository,
        AccountTokensRepository,
        PasswordResetService,
        InvitationMailer,
        InvitationDeliveryRepository,
        InvitationService,
        GoogleNewcomersRepository,
        EmailChangeService,
        EmailChangeRepository,
      ],
      exports: [
        EmailChangeService,
        InvitationMailer,
        InvitationService,
        GoogleNewcomersRepository,
        AuthService,
        SessionService,
        SessionsRepository,
        BrowserSessions,
        KnownDevicesRepository,
        SecurityMailer,
        SignInThrottle,
      ],
    };
  }
}
