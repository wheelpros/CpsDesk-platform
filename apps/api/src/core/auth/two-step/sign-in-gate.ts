import { Inject, Injectable } from "@nestjs/common";
import type { CurrentUser } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { AuthService } from "../auth.service";
import { KnownDevicesRepository } from "../devices/known-devices.repository";
import type { Browser } from "../sessions/browser-sessions";
import type { StartedSession } from "../sessions/session.service";
import type { UserRow } from "../sessions/sessions.repository";
import { hashToken, newToken } from "../tokens";
import { TwoStepCodesService } from "./codes/two-step-codes.service";
import type { TwoStepVault } from "./codes/two-step-vault";
import { TWO_STEP_VAULT } from "./codes/two-step-vault.provider";
import { PendingSignInsRepository } from "./pending/pending-sign-ins.repository";
import { TwoStepMethods } from "./two-step-methods";
import { TwoStepSettingsRepository } from "./two-step-settings.repository";

const PENDING_MS = 15 * 60_000;

/** The secret for the browser's cookie while a sign-in waits for its code. */
export interface PendingSignIn {
  token: string;
  expiresAt: Date;
}

export type Admission =
  | { kind: "signed_in"; user: CurrentUser; session: StartedSession }
  | { kind: "code_needed"; pending: PendingSignIn };

/**
 * Every way in (password, Google, an invitation) ends here, once the person
 * has proved who they are: the session opens, or waits for the second step.
 */
@Injectable()
export class SignInGate {
  constructor(
    @Inject(TWO_STEP_VAULT) private readonly vault: TwoStepVault | null,
    private readonly auth: AuthService,
    private readonly codes: TwoStepCodesService,
    private readonly settings: TwoStepSettingsRepository,
    private readonly methods: TwoStepMethods,
    private readonly devices: KnownDevicesRepository,
    private readonly pending: PendingSignInsRepository,
  ) {}

  async admit(
    agency: AgencyRow,
    user: UserRow,
    browser: Browser,
    actor: Actor,
  ): Promise<Admission> {
    if (await this.needsCode(user, browser)) {
      const pending = await this.hold(user, false);
      const accepted = this.methods.accepted(user, await this.settings.find(agency.id, user.id));
      if (accepted?.method === "email") await this.codes.email(agency, user);
      return { kind: "code_needed", pending };
    }
    const started = await this.auth.startSession(agency, user, browser, actor);
    return { kind: "signed_in", ...started };
  }

  /** Lets someone who just gave a code set up another phone or method. */
  holdForReplacing(user: UserRow): Promise<PendingSignIn> {
    return this.hold(user, true);
  }

  private async needsCode(user: UserRow, { deviceToken }: Browser): Promise<boolean> {
    if (!this.vault) return false;
    if (!deviceToken) return true;
    const isTrusted = await this.devices.isTrusted(user.agencyId, user.id, hashToken(deviceToken));
    if (!isTrusted) return true;
    // A trusted browser still sets it up, such as after the Director's reset or on becoming the Director.
    return !this.methods.accepted(user, await this.settings.find(user.agencyId, user.id));
  }

  private async hold(user: UserRow, isReplacing: boolean): Promise<PendingSignIn> {
    const token = newToken();
    const expiresAt = new Date(Date.now() + PENDING_MS);
    await this.pending.create(user.agencyId, {
      userId: user.id,
      tokenHash: hashToken(token),
      isReplacing,
      expiresAt,
    });
    return { token, expiresAt };
  }
}
