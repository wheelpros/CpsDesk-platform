import { ForbiddenException, Injectable } from "@nestjs/common";
import { hasJoined } from "../auth/joined";
import type { UserRow } from "../auth/sessions/sessions.repository";

/** Access to the shared transport does not confer access to any module's events. */
@Injectable()
export class LiveListenerPolicy {
  assert(user: UserRow): void {
    if (
      user.status === "active" &&
      (user.kind === "staff" || (user.clientAccountId && hasJoined(user)))
    )
      return;
    throw new ForbiddenException("Live updates require an active account");
  }
}
