import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { DemoAccount } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { AuthService } from "../../../core/auth/auth.service";
import type { Browser } from "../../../core/auth/sessions/browser-sessions";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DemoCopiesRepository } from "../copies/copies.repository";
import { mayBeCopy } from "../demo-site";
import { DemoAccountsRepository } from "./accounts.repository";

const STAFF_ORDER = ["director", "super_admin", "admin", "account_manager"];

/**
 * Demo sites only: lets whoever is signed in become any other account in the
 * agency, so a visitor can see each role's view. Everywhere else it doesn't exist.
 */
@Injectable()
export class DemoAccountsService {
  constructor(
    private readonly accounts: DemoAccountsRepository,
    private readonly auth: AuthService,
    private readonly copies: DemoCopiesRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async list(agencyId: string): Promise<DemoAccount[]> {
    this.requireDemo();
    const rows = await this.accounts.activeAccounts(agencyId);
    return rows.sort(byRoleThenName).map(toDemoAccount);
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
    const copy = mayBeCopy(this.config, agency) ? await this.copies.find(agency.id) : null;
    const started = await this.auth.startSession(agency, target, browser, actor, copy?.endsAt);
    await this.auth.signOut(agency.id, current.session.id, actor);
    return started;
  }

  private requireDemo() {
    if (!this.config.DEMO_MODE) throw new NotFoundException("Not found");
  }
}

function rank(user: UserRow): number {
  if (user.kind === "client") return STAFF_ORDER.length;
  const index = STAFF_ORDER.indexOf(user.role ?? "");
  return index === -1 ? STAFF_ORDER.length - 1 : index;
}

function byRoleThenName(a: UserRow, b: UserRow): number {
  return rank(a) - rank(b) || a.name.localeCompare(b.name);
}

function toDemoAccount(user: UserRow): DemoAccount {
  return { id: user.id, name: user.name, email: user.email, kind: user.kind, role: user.role };
}
