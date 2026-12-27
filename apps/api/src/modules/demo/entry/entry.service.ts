import { ConflictException, GoneException, Inject, Injectable } from "@nestjs/common";
import type { DemoDoor, DemoInvitation } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { AuthService } from "../../../core/auth/auth.service";
import type { Browser } from "../../../core/auth/sessions/browser-sessions";
import { notFound } from "../../../core/http/not-found";
import { DemoCopiesRepository } from "../copies/copies.repository";
import { isMainDemo, mayBeCopy } from "../demo-site";
import { stateOf, type DemoLinkRow } from "../links/link-state";
import { DemoEntryRepository } from "./entry.repository";

const PASS_SECONDS = 60;

/**
 * A visitor's way in. Their link opens on the main demo, which hands out a
 * pass; the pass is spent on the copy's own address, where the session
 * belongs. The code never reaches the copy, and no session crosses over.
 */
@Injectable()
export class DemoEntryService {
  constructor(
    private readonly entry: DemoEntryRepository,
    private readonly copies: DemoCopiesRepository,
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** What the link says. A preview in a chat app may ask this; it starts nothing. */
  async look(agency: AgencyRow, code: string): Promise<DemoInvitation> {
    const link = await this.linkWith(agency, code);
    return {
      state: invitationStateOf(link),
      visitorName: link.visitorName,
      company: link.company,
      days: link.days,
      endsAt: link.openedAt ? link.endsAt.toISOString() : null,
      contactUrl: this.config.DEMO_CONTACT_URL,
    };
  }

  async open(agency: AgencyRow, code: string): Promise<DemoDoor> {
    const link = await this.linkWith(agency, code);
    const opened = await this.entry.open(agency.id, code);
    if (!opened) throw invitationStateOf(link) === "preparing" ? stillPreparing() : demoEnded();
    const copyId = opened.copyAgencyId!;
    await this.copies.setEnd(copyId, opened.endsAt);
    const pass = await this.entry.issuePass(copyId, PASS_SECONDS);
    // After the #, so no server on the way logs it.
    return { url: webUrlOf(this.config, opened.copySubdomain, `/demo#${pass}`) };
  }

  /** On the copy's own address. The session never outlives the demo. */
  async enter(agency: AgencyRow, pass: string, browser: Browser, actor: Actor) {
    const copy = mayBeCopy(this.config, agency) ? await this.copies.find(agency.id) : null;
    if (!copy) throw notFound();
    if (copy.endsAt <= new Date()) throw demoEnded();
    const director = await this.entry.spendPass(agency.id, pass);
    if (!director) throw passUsed();
    return this.auth.startSession(agency, director, browser, actor, copy.endsAt);
  }

  private async linkWith(agency: AgencyRow, code: string): Promise<DemoLinkRow> {
    const link = isMainDemo(this.config, agency)
      ? await this.entry.findByCode(agency.id, code)
      : null;
    if (!link) throw notFound();
    return link;
  }
}

function invitationStateOf(link: DemoLinkRow): DemoInvitation["state"] {
  const state = stateOf(link);
  if (state === "preparing") return "preparing";
  return state === "active" || state === "not_opened" ? "ready" : "ended";
}

const stillPreparing = () =>
  new ConflictException({ code: "demo_preparing", message: "This demo is still being prepared" });

const demoEnded = () => new GoneException({ code: "demo_ended", message: "This demo has ended" });

const passUsed = () =>
  new GoneException({
    code: "demo_pass_used",
    message: "This way in worked once. Open your personal link again.",
  });
