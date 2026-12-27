import { Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import type { ChangePassword, CurrentUser, SignIn } from "@cpsdesk/contracts";
import { PermissionService } from "../permissions/permission.service";
import { hashPassword, verifyPassword } from "./password";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { SecurityMailer } from "./security-emails/security-mailer";
import type { Browser } from "./sessions/browser-sessions";
import { SessionService, type ActiveSession } from "./sessions/session.service";
import { SessionsRepository, type UserRow } from "./sessions/sessions.repository";

// One message for every failure, so sign-in never reveals which emails exist.
const WRONG_CREDENTIALS = "That email and password don't match an account here";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly sessions: SessionService,
    private readonly accounts: SessionsRepository,
    private readonly permissions: PermissionService,
    private readonly security: SecurityMailer,
  ) {}

  /** Whose email and password these are. SignInGate decides what comes next. */
  async authenticate(agency: AgencyRow, input: SignIn, actor: Actor): Promise<UserRow> {
    const user = await this.accounts.findUserByEmail(agency.id, input.email);
    const isMatch = await verifyPassword(user?.passwordHash ?? null, input.password);
    if (!user || !isMatch || user.status !== "active") {
      // Counted by alerts. Who it was stays out of the logs and in the change history.
      this.logger.warn({ event: "sign_in_failed", agency: agency.subdomain });
      if (user) await this.accounts.recordFailedSignIn(agency.id, user.id, actor);
      throw new UnauthorizedException(WRONG_CREDENTIALS);
    }
    return user;
  }

  /** For a person SignInGate lets in, or a demo visitor, whose sessions end with their demo. */
  async startSession(
    agency: AgencyRow,
    user: UserRow,
    browser: Browser,
    actor: Actor,
    endsBy?: Date,
  ) {
    const session = await this.sessions.start(agency.id, user.id, browser, actor, endsBy);
    if (session.device === "new") {
      this.security.send(agency, user, "newDevice", browser.userAgent);
    }
    return { user: await this.toCurrentUser(agency.id, user), session };
  }

  signOut(agencyId: string, sessionId: string, actor: Actor): Promise<void> {
    return this.sessions.end(agencyId, sessionId, actor);
  }

  /** A new password ends every other session, so a stolen one stops working. */
  async changePassword(
    agency: AgencyRow,
    auth: ActiveSession,
    input: ChangePassword,
    browser: Browser,
    actor: Actor,
  ): Promise<void> {
    if (!(await verifyPassword(auth.user.passwordHash, input.currentPassword))) {
      throw new UnauthorizedException("Your current password is not correct");
    }
    const passwordHash = await hashPassword(input.newPassword);
    await this.accounts.changePassword(
      agency.id,
      { userId: auth.user.id, passwordHash, keep: auth.session },
      actor,
    );
    this.security.send(agency, auth.user, "passwordChanged", browser.userAgent);
  }

  async toCurrentUser(agencyId: string, user: UserRow): Promise<CurrentUser> {
    return {
      id: user.id,
      kind: user.kind,
      role: user.role,
      name: user.name,
      email: user.email,
      locale: user.locale,
      permissions: await this.permissions.held(agencyId, user),
      ownsCompany: await this.accounts.ownsCompany(agencyId, user),
    };
  }
}
