import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { DemoAccount } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { AuthService } from "../../../core/auth/auth.service";
import type { Browser } from "../../../core/auth/sessions/browser-sessions";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DemoCopiesRepository, type DemoCopyRow } from "../copies/copies.repository";
import { mayBeCopy } from "../demo-site";
import { accountPerRole } from "./account-per-role";
import { DemoAccountsRepository } from "./accounts.repository";

/**
 * Demo sites only: lets whoever is signed in see the agency as each role does.
 * Everywhere else it doesn't exist.
 */
@Injectable()
export class DemoAccountsService {
  constructor(
    private readonly accounts: DemoAccountsRepository,
    private readonly auth: AuthService,
    private readonly copies: DemoCopiesRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async list(agency: AgencyRow): Promise<DemoAccount[]> {
    this.requireDemo();
    const people = await this.accounts.activeAccounts(agency.id);
    const isCopy = (await this.copyOf(agency)) !== null;
    return accountPerRole(people).map((person) => toDemoAccount(person, isCopy));
  }

  /** Starts a session as the chosen account and ends the current one. */
  async switchTo(
    agency: AgencyRow,
    current: ActiveSession,
    userId: string,
    browser: Browser,
    actor: Actor,
  ) {
    this.requireDemo();
    const target = await this.accounts.findActive(agency.id, userId);
    if (!target) throw new NotFoundException("Not found");
    const copy = await this.copyOf(agency);
    const started = await this.auth.startSession(agency, target, browser, actor, copy?.endsAt);
    await this.auth.signOut(agency.id, current.session.id, actor);
    return started;
  }

  private async copyOf(agency: AgencyRow): Promise<DemoCopyRow | null> {
    return mayBeCopy(this.config, agency) ? this.copies.find(agency.id) : null;
  }

  private requireDemo() {
    if (!this.config.DEMO_MODE) throw new NotFoundException("Not found");
  }
}

/** In a visitor's copy the Director is the visitor. */
function toDemoAccount({ id, kind, role, name }: UserRow, isCopy: boolean): DemoAccount {
  return { id, kind, role, name: isCopy && role === "director" ? name : null };
}
