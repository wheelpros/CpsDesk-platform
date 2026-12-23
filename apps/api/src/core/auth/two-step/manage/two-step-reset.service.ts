import { Injectable } from "@nestjs/common";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../http/not-found";
import { SecurityMailer } from "../../security-emails/security-mailer";
import { TwoStepSettingsRepository } from "../two-step-settings.repository";

/** Turns someone's two-step sign-in off until their next sign-in, when they set it up again. */
@Injectable()
export class TwoStepResetService {
  constructor(
    private readonly settings: TwoStepSettingsRepository,
    private readonly security: SecurityMailer,
  ) {}

  async reset(agency: AgencyRow, userId: string, actor: Actor): Promise<void> {
    if (!(await this.tryReset(agency, userId, actor))) throw notFound();
  }

  /** False when there is no such person, or they haven't set it up. */
  async tryReset(agency: AgencyRow, userId: string, actor: Actor): Promise<boolean> {
    const user = isUuid(userId) ? await this.settings.reset(agency.id, userId, actor) : null;
    if (user) this.security.send(agency, user, "twoStepReset");
    return user !== null;
  }
}
