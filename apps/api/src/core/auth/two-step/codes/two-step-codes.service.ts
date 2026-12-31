import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { RECOVERY_CODE_COUNT } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../sessions/sessions.repository";
import { SecurityMailer } from "../../security-emails/security-mailer";
import { TwoStepMethods } from "../two-step-methods";
import { TwoStepSettingsRepository, type TwoStepSettings } from "../two-step-settings.repository";
import { EmailCodeMailer } from "./email-code.mailer";
import { EmailCodeRepository } from "./email-code.repository";
import { matchingStep } from "./totp";
import { newEmailCode, newRecoveryCode, type TwoStepVault } from "./two-step-vault";
import { TWO_STEP_VAULT } from "./two-step-vault.provider";

export const EMAIL_CODE_MINUTES = 10;
const RESEND_AFTER_MS = 60_000;
const SIX_DIGITS = /^\d{6}$/;

/** Makes two-step codes and checks them, wherever they come from. */
@Injectable()
export class TwoStepCodesService {
  constructor(
    @Inject(TWO_STEP_VAULT) private readonly configured: TwoStepVault | null,
    private readonly settings: TwoStepSettingsRepository,
    private readonly methods: TwoStepMethods,
    private readonly emailCodes: EmailCodeRepository,
    private readonly mailer: EmailCodeMailer,
    private readonly security: SecurityMailer,
  ) {}

  /** The routes answer as if they weren't there while two-step sign-in is off. */
  get vault(): TwoStepVault {
    if (!this.configured) throw new NotFoundException("Not found");
    return this.configured;
  }

  /** Emails a new code. A second request within a minute changes nothing: the first still works. */
  async email(agency: AgencyRow, user: UserRow): Promise<void> {
    const code = newEmailCode();
    const isNew = await this.emailCodes.replace(
      agency.id,
      {
        userId: user.id,
        codeHash: this.vault.hashCode(code, ownerOf(user)),
        expiresAt: new Date(Date.now() + EMAIL_CODE_MINUTES * 60_000),
      },
      new Date(Date.now() - RESEND_AFTER_MS),
    );
    if (isNew) this.mailer.send(agency, user, code, EMAIL_CODE_MINUTES);
  }

  spendEmailCode(user: UserRow, code: string): Promise<boolean> {
    return this.emailCodes.spend(user.agencyId, user.id, this.vault.hashCode(code, ownerOf(user)));
  }

  /** Accepts a code from the person's app or email, or one of their recovery codes. */
  async assertRight(
    agency: AgencyRow,
    { user, settings }: { user: UserRow; settings: TwoStepSettings },
    code: string,
    { actor, userAgent }: { actor: Actor; userAgent: string | null },
  ): Promise<void> {
    if (!SIX_DIGITS.test(code)) {
      const hash = this.vault.hashCode(code, ownerOf(user));
      if (await this.settings.spendRecoveryCode(agency.id, user.id, hash, actor)) {
        this.security.send(agency, user, "recoveryCodeUsed", userAgent);
        return;
      }
    } else if (await this.isCurrentCode(user, settings, code)) {
      return;
    }
    await this.settings.recordFailure(agency.id, user.id, actor);
    throw wrongCode();
  }

  /** Fresh recovery codes for the person to keep, and the hashes to store. */
  newRecoveryCodes(user: UserRow): { codes: string[]; hashes: string[] } {
    const codes = Array.from({ length: RECOVERY_CODE_COUNT }, newRecoveryCode);
    const hashes = codes.map((code) => this.vault.hashCode(code.replace("-", ""), ownerOf(user)));
    return { codes, hashes };
  }

  private async isCurrentCode(user: UserRow, settings: TwoStepSettings, code: string) {
    if (!this.methods.accepted(user, settings)) return false;
    if (settings.method === "email") return this.spendEmailCode(user, code);
    const secret = this.vault.open(settings.sealedSecret!, ownerOf(user));
    const step = matchingStep(secret, code, { after: settings.lastUsedStep });
    return step !== null && this.settings.useStep(user.agencyId, user.id, step);
  }
}

export const ownerOf = (user: UserRow) => ({ agencyId: user.agencyId, userId: user.id });

export const wrongCode = () =>
  new BadRequestException({ code: "wrong_code", message: "That code isn't right" });
