import { Inject, Injectable } from "@nestjs/common";
import type { SignInReply } from "@cpsdesk/contracts";
import type { FastifyReply, FastifyRequest } from "fastify";
import { APP_CONFIG, type AppConfig } from "../../../config";
import type { Admission, PendingSignIn } from "../two-step/sign-in-gate";
import type { StartedSession } from "./session.service";
import {
  DEVICE_COOKIE_MS,
  deviceCookieName,
  pendingCookieName,
  sessionCookieName,
  sessionCookieOptions,
} from "./session-cookie";

/** What a sign-in needs to know about the browser it comes from. */
export interface Browser {
  userAgent: string | null;
  deviceToken: string | null;
}

/** Carries sessions between the API and the browser's cookies. */
@Injectable()
export class BrowserSessions {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  browserOf(request: FastifyRequest): Browser {
    return {
      userAgent: request.headers["user-agent"]?.slice(0, 500) ?? null,
      deviceToken: request.cookies?.[deviceCookieName(this.config)] || null,
    };
  }

  /** Signs the browser in, and lets it be recognised next time. */
  open(reply: FastifyReply, started: StartedSession): void {
    reply.setCookie(
      sessionCookieName(this.config),
      started.token,
      sessionCookieOptions(this.config, started.expiresAt),
    );
    reply.setCookie(
      deviceCookieName(this.config),
      started.deviceToken,
      sessionCookieOptions(this.config, new Date(Date.now() + DEVICE_COOKIE_MS)),
    );
  }

  pendingTokenOf(request: FastifyRequest): string | null {
    return request.cookies?.[pendingCookieName(this.config)] || null;
  }

  /** The password was right; the two-step page comes next. */
  wait(reply: FastifyReply, { token, expiresAt }: PendingSignIn): void {
    reply.setCookie(
      pendingCookieName(this.config),
      token,
      sessionCookieOptions(this.config, expiresAt),
    );
  }

  stopWaiting(reply: FastifyReply): void {
    reply.clearCookie(pendingCookieName(this.config), sessionCookieOptions(this.config));
  }

  /** Signs the browser in, or has it wait for the code, and answers which. */
  admit(reply: FastifyReply, admission: Admission): SignInReply {
    if (admission.kind === "code_needed") {
      this.wait(reply, admission.pending);
      return { twoStep: true };
    }
    this.open(reply, admission.session);
    return admission.user;
  }

  /** Signs the browser out. It stays recognised, so its next sign-in isn't a stranger's. */
  close(reply: FastifyReply): void {
    reply.clearCookie(sessionCookieName(this.config), sessionCookieOptions(this.config));
  }
}
