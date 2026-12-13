import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { ChangePassword, CurrentUser, SignIn } from "@cpsdesk/contracts";
import { PermissionService } from "../permissions/permission.service";
import { hashPassword, verifyPassword } from "./password";
import type { Actor } from "@cpsdesk/db";
import { SessionService, type ActiveSession } from "./sessions/session.service";
import { SessionsRepository, type UserRow } from "./sessions/sessions.repository";

// One message for every failure, so sign-in never reveals which emails exist.
const WRONG_CREDENTIALS = "That email and password don't match an account here";

@Injectable()
export class AuthService {
  constructor(
    private readonly sessions: SessionService,
    private readonly accounts: SessionsRepository,
    private readonly permissions: PermissionService,
  ) {}

  async signIn(agencyId: string, input: SignIn, userAgent: string | null, actor: Actor) {
    const user = await this.accounts.findUserByEmail(agencyId, input.email);
    const isMatch = await verifyPassword(user?.passwordHash ?? null, input.password);
    if (!user || !isMatch || user.status !== "active") {
      throw new UnauthorizedException(WRONG_CREDENTIALS);
    }
    return this.startSession(agencyId, user, userAgent, actor);
  }

  /** For a person who has just proved who they are, by password or by an emailed link. */
  async startSession(agencyId: string, user: UserRow, userAgent: string | null, actor: Actor) {
    const { token, expiresAt } = await this.sessions.start(agencyId, user.id, userAgent, actor);
    return { user: await this.toCurrentUser(agencyId, user), token, expiresAt };
  }

  signOut(agencyId: string, sessionId: string, actor: Actor): Promise<void> {
    return this.sessions.end(agencyId, sessionId, actor);
  }

  /** A new password ends every other session, so a stolen one stops working. */
  async changePassword(
    agencyId: string,
    auth: ActiveSession,
    input: ChangePassword,
    actor: Actor,
  ): Promise<void> {
    if (!(await verifyPassword(auth.user.passwordHash, input.currentPassword))) {
      throw new UnauthorizedException("Your current password is not correct");
    }
    const passwordHash = await hashPassword(input.newPassword);
    await this.accounts.changePassword(
      agencyId,
      { userId: auth.user.id, passwordHash, keepSessionId: auth.session.id },
      actor,
    );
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
