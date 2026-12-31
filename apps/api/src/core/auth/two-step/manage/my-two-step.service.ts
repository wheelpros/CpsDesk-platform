import { ConflictException, Injectable } from "@nestjs/common";
import type { MyTwoStep, RecoveryCodes } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { SecurityMailer } from "../../security-emails/security-mailer";
import type { UserRow } from "../../sessions/sessions.repository";
import { TwoStepCodesService } from "../codes/two-step-codes.service";
import { SignInGate, type PendingSignIn } from "../sign-in-gate";
import { TwoStepMethods } from "../two-step-methods";
import { TwoStepSettingsRepository } from "../two-step-settings.repository";

/** Who is asking, and from where. */
export interface Asker {
  user: UserRow;
  actor: Actor;
  userAgent: string | null;
}

/** A signed-in person's own two-step sign-in. Every change asks for a code first. */
@Injectable()
export class MyTwoStepService {
  constructor(
    private readonly codes: TwoStepCodesService,
    private readonly settings: TwoStepSettingsRepository,
    private readonly methods: TwoStepMethods,
    private readonly gate: SignInGate,
    private readonly security: SecurityMailer,
  ) {}

  async mine(user: UserRow): Promise<MyTwoStep> {
    // Refuses here while two-step sign-in is off, so the page hides the section.
    void this.codes.vault;
    const accepted = this.methods.accepted(user, await this.settings.find(user.agencyId, user.id));
    return {
      method: accepted?.method ?? null,
      setUpAt: accepted?.createdAt.toISOString() ?? null,
      recoveryCodesLeft: await this.settings.recoveryCodesLeft(user.agencyId, user.id),
    };
  }

  async emailCode(agency: AgencyRow, user: UserRow): Promise<void> {
    const accepted = this.methods.accepted(user, await this.settingsOf(user));
    if (accepted?.method !== "email") throw notSetUp();
    await this.codes.email(agency, user);
  }

  async renewRecoveryCodes(agency: AgencyRow, asker: Asker, code: string): Promise<RecoveryCodes> {
    await this.confirm(agency, asker, code);
    const recovery = this.codes.newRecoveryCodes(asker.user);
    await this.settings.renewRecoveryCodes(agency.id, asker.user.id, recovery.hashes, asker.actor);
    this.security.send(agency, asker.user, "recoveryCodesRenewed", asker.userAgent);
    return { recoveryCodes: recovery.codes };
  }

  /** The current phone or method keeps working until the new one's first code is right. */
  async startReplacing(agency: AgencyRow, asker: Asker, code: string): Promise<PendingSignIn> {
    await this.confirm(agency, asker, code);
    return this.gate.holdForReplacing(asker.user);
  }

  private async confirm(agency: AgencyRow, { user, actor, userAgent }: Asker, code: string) {
    const settings = await this.settingsOf(user);
    await this.codes.assertRight(agency, { user, settings }, code, { actor, userAgent });
  }

  private async settingsOf(user: UserRow) {
    void this.codes.vault;
    const settings = await this.settings.find(user.agencyId, user.id);
    if (!settings) throw notSetUp();
    return settings;
  }
}

const notSetUp = () => new ConflictException("Two-step sign-in isn't set up this way");
