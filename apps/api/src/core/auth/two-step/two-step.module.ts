import { Module } from "@nestjs/common";
import { EmailCodeMailer } from "./codes/email-code.mailer";
import { EmailCodeRepository } from "./codes/email-code.repository";
import { TwoStepCodesService } from "./codes/two-step-codes.service";
import { twoStepVaultProvider } from "./codes/two-step-vault.provider";
import { MyTwoStepController } from "./manage/my-two-step.controller";
import { MyTwoStepService } from "./manage/my-two-step.service";
import { TwoStepResetController } from "./manage/two-step-reset.controller";
import { TwoStepResetService } from "./manage/two-step-reset.service";
import { PendingSignInsRepository } from "./pending/pending-sign-ins.repository";
import { TwoStepSignInService } from "./pending/two-step-sign-in.service";
import { TwoStepController } from "./pending/two-step.controller";
import { SignInGate } from "./sign-in-gate";
import { TwoStepMethods } from "./two-step-methods";
import { TwoStepSettingsRepository } from "./two-step-settings.repository";

/** The second step of every sign-in. AuthModule is global, so what this uses of it needs no import. */
@Module({
  controllers: [TwoStepController, MyTwoStepController, TwoStepResetController],
  providers: [
    twoStepVaultProvider,
    SignInGate,
    TwoStepSignInService,
    PendingSignInsRepository,
    TwoStepCodesService,
    EmailCodeRepository,
    EmailCodeMailer,
    TwoStepSettingsRepository,
    TwoStepMethods,
    MyTwoStepService,
    TwoStepResetService,
  ],
  exports: [SignInGate],
})
export class TwoStepModule {}
