import { ConflictException, GoneException, Injectable } from "@nestjs/common";
import {
  TRUSTED_DEVICE_DAYS,
  TWO_STEP_METHODS,
  type CurrentUser,
  type SetUpTwoStep,
  type TwoStepApp,
  type TwoStepState,
  type VerifyTwoStep,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { agencyNameIn } from "../../account-tokens/agency-name";
import { AuthService } from "../../auth.service";
import { KnownDevicesRepository } from "../../devices/known-devices.repository";
import { SecurityMailer } from "../../security-emails/security-mailer";
import type { Browser } from "../../sessions/browser-sessions";
import type { StartedSession } from "../../sessions/session.service";
import type { UserRow } from "../../sessions/sessions.repository";
import { hashToken } from "../../tokens";
import { toBase32 } from "../codes/base32";
import { matchingStep, newTotpSecret, totpUri } from "../codes/totp";
import { ownerOf, TwoStepCodesService, wrongCode } from "../codes/two-step-codes.service";
import { TwoStepMethods } from "../two-step-methods";
import {
  TwoStepSettingsRepository,
  type Replacing,
  type TwoStepSettings,
} from "../two-step-settings.repository";
import { PendingSignInsRepository, type PendingRow } from "./pending-sign-ins.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A sign-in that waits for its second step, with whose it is. */
export interface Waiting {
  agency: AgencyRow;
  user: UserRow;
  pending: PendingRow;
  settings: TwoStepSettings | null;
  /** The settings again, or null when the person may no longer use them. */
  accepted: TwoStepSettings | null;
}

interface From {
  browser: Browser;
  actor: Actor;
}

export interface Finished {
  user: CurrentUser;
  /** Null when the person was signed in already and only changed their second step. */
  session: StartedSession | null;
}

/** The second step of signing in: giving a code, or setting codes up the first time. */
@Injectable()
export class TwoStepSignInService {
  constructor(
    private readonly codes: TwoStepCodesService,
    private readonly settings: TwoStepSettingsRepository,
    private readonly methods: TwoStepMethods,
    private readonly pending: PendingSignInsRepository,
    private readonly devices: KnownDevicesRepository,
    private readonly auth: AuthService,
    private readonly security: SecurityMailer,
  ) {}

  async find(agency: AgencyRow, token: string | null): Promise<Waiting> {
    const found = token ? await this.pending.findLive(agency.id, hashToken(token)) : null;
    if (!found) throw signInAgain();
    const settings = await this.settings.find(agency.id, found.user.id);
    return { agency, ...found, settings, accepted: this.methods.accepted(found.user, settings) };
  }

  stateOf(waiting: Waiting): TwoStepState {
    const { user, accepted } = waiting;
    return {
      step: isSettingUp(waiting) ? "setup" : "verify",
      method: accepted?.method ?? null,
      choices: this.methods.choicesFor(user),
      email: user.email,
    };
  }

  async offerApp(waiting: Waiting): Promise<TwoStepApp> {
    assertSettingUp(waiting);
    const { agency, user, pending } = waiting;
    const owner = ownerOf(user);
    const offered = this.codes.vault.seal(newTotpSecret(), owner);
    const kept = await this.pending.offerSecret(agency.id, pending.id, offered);
    if (!kept) throw signInAgain();
    const secret = this.codes.vault.open(kept, owner);
    return {
      uri: totpUri(secret, agencyNameIn(agency, user.locale), user.email),
      key: toBase32(secret),
    };
  }

  async emailCode(waiting: Waiting): Promise<void> {
    const { agency, user, settings } = waiting;
    const method = isSettingUp(waiting) ? null : settings?.method;
    if (method === "app" || !this.methods.choicesFor(user).includes("email")) throw notOffered();
    await this.codes.email(agency, user);
  }

  async setUp(
    waiting: Waiting,
    input: SetUpTwoStep,
    from: From,
  ): Promise<Finished & { recoveryCodes: string[] }> {
    assertSettingUp(waiting);
    const { agency, user } = waiting;
    if (!this.methods.choicesFor(user).includes(input.method)) throw notOffered();

    const actor = { ...from.actor, userId: user.id };
    const proof = await this.proofOf(waiting, input, actor);
    const recovery = this.codes.newRecoveryCodes(user);
    const isSaved = await this.settings.save(
      agency.id,
      { userId: user.id, method: input.method, recoveryHashes: recovery.hashes, ...proof },
      replacingOf(waiting),
      actor,
    );
    if (!isSaved) throw signInAgain();
    this.security.send(agency, user, "twoStepSetUp", from.browser.userAgent);
    const finished = await this.finish(waiting, input.trustDevice, from);
    return { ...finished, recoveryCodes: recovery.codes };
  }

  async verify(waiting: Waiting, input: VerifyTwoStep, from: From): Promise<Finished> {
    const { agency, user, settings } = waiting;
    if (isSettingUp(waiting) || !settings) throw notOffered();
    await this.codes.assertRight(agency, { user, settings }, input.code, {
      actor: { ...from.actor, userId: user.id },
      userAgent: from.browser.userAgent,
    });
    return this.finish(waiting, input.trustDevice, from);
  }

  /** The first code shows that the app, or the inbox, is really theirs. */
  private async proofOf(
    { agency, user, pending }: Waiting,
    { method, code }: SetUpTwoStep,
    actor: Actor,
  ): Promise<Pick<TwoStepSettings, "sealedSecret" | "lastUsedStep">> {
    if (method === "email") {
      if (await this.codes.spendEmailCode(user, code)) {
        return { sealedSecret: null, lastUsedStep: null };
      }
    } else if (pending.sealedSecret) {
      const step = matchingStep(this.codes.vault.open(pending.sealedSecret, ownerOf(user)), code);
      if (step !== null) return { sealedSecret: pending.sealedSecret, lastUsedStep: step };
    }
    await this.settings.recordFailure(agency.id, user.id, actor);
    throw wrongCode();
  }

  private async finish(
    { agency, user, pending }: Waiting,
    trustDevice: boolean,
    { browser, actor }: From,
  ): Promise<Finished> {
    if (!(await this.pending.finish(agency.id, pending.id))) throw signInAgain();
    if (pending.isReplacing) {
      return { user: await this.auth.toCurrentUser(agency.id, user), session: null };
    }
    const started = await this.auth.startSession(agency, user, browser, actor);
    if (trustDevice) {
      const until = new Date(Date.now() + TRUSTED_DEVICE_DAYS * DAY_MS);
      await this.devices.trust(agency.id, user.id, hashToken(started.session.deviceToken), until);
    }
    return started;
  }
}

const isSettingUp = ({ pending, accepted }: Waiting) => pending.isReplacing || !accepted;

/** Settings the person may no longer use go, with the trust browsers got from them. */
function replacingOf({ pending, settings, accepted }: Waiting): Replacing {
  const outdated = accepted ? null : settings;
  const own = outdated ? [outdated.method] : [];
  return {
    methods: pending.isReplacing ? TWO_STEP_METHODS : own,
    endsTrust: outdated !== null,
  };
}

function assertSettingUp(waiting: Waiting) {
  if (!isSettingUp(waiting)) throw notOffered();
}

const signInAgain = () =>
  new GoneException({ code: "sign_in_again", message: "This sign-in ran out. Start again" });

const notOffered = () => new ConflictException("That isn't possible at this point");
