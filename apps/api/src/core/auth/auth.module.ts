import { Global, Module, type DynamicModule } from "@nestjs/common";
import { AccountTokensRepository } from "./account-tokens/account-tokens.repository";
import { InvitationController } from "./account-tokens/invitation/invitation.controller";
import { InvitationService } from "./account-tokens/invitation/invitation.service";
import { PasswordResetController } from "./account-tokens/password-reset/password-reset.controller";
import { PasswordResetService } from "./account-tokens/password-reset/password-reset.service";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import type { IdentityProvider } from "./google/google-identity";
import { GoogleModule } from "./google/google.module";
import { KnownDevicesRepository } from "./devices/known-devices.repository";
import { SecurityMailer } from "./security-emails/security-mailer";
import { BrowserSessions } from "./sessions/browser-sessions";
import { SessionService } from "./sessions/session.service";
import { SessionsRepository } from "./sessions/sessions.repository";
import { SignInThrottle } from "./throttle/sign-in-throttle";

@Global()
@Module({})
export class AuthModule {
  static register(identityProvider?: IdentityProvider): DynamicModule {
    return {
      module: AuthModule,
      imports: [GoogleModule.register(identityProvider)],
      controllers: [AuthController, PasswordResetController, InvitationController],
      providers: [
        AuthService,
        SessionService,
        SessionsRepository,
        BrowserSessions,
        KnownDevicesRepository,
        SignInThrottle,
        SecurityMailer,
        AccountTokensRepository,
        PasswordResetService,
        InvitationService,
      ],
      exports: [AuthService, SessionService, SessionsRepository, BrowserSessions],
    };
  }
}
