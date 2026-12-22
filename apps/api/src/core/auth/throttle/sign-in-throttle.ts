import { HttpException, HttpStatus, Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { KnownDevicesRepository } from "../devices/known-devices.repository";
import { hashToken } from "../tokens";

const WINDOW = "15 minutes";

type Limiter = ReturnType<FastifyInstance["createRateLimit"]>;
type ThrottledRequest = FastifyRequest & { throttledAccount?: string };

/**
 * Slows down password guessing. Wrong passwords are limited per client address,
 * and to the same number per account from anywhere. Right ones don't count, so
 * an office behind one address never uses up its tries.
 *
 * A browser the person has signed in on before has tries of its own. Someone
 * else guessing at an account therefore can't keep its owner out.
 */
@Injectable()
export class SignInThrottle implements OnModuleInit {
  private readonly logger = new Logger(SignInThrottle.name);
  private limiters: Limiter[] = [];

  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly devices: KnownDevicesRepository,
  ) {}

  onModuleInit() {
    const server = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
    const max = server.signInAttemptLimit;
    this.limiters = [
      server.createRateLimit({
        max,
        timeWindow: WINDOW,
        keyGenerator: (request) => `sign-in:address:${request.ip}`,
      }),
      server.createRateLimit({
        max,
        timeWindow: WINDOW,
        keyGenerator: (request) => (request as ThrottledRequest).throttledAccount!,
      }),
    ];
  }

  /**
   * Runs one try. It is counted before the password is checked, so tries sent
   * at the same moment can't slip past, and given back when it succeeds.
   */
  async attempt<T>(
    request: FastifyRequest,
    agency: AgencyRow,
    who: { email: string; deviceToken: string | null },
    signIn: () => Promise<T>,
  ): Promise<T> {
    (request as ThrottledRequest).throttledAccount = await this.accountKey(agency, who);
    for (const limiter of this.limiters) {
      const minutes = await minutesBlocked(limiter, request);
      if (minutes === null) continue;
      this.logger.warn({ event: "sign_in_blocked", agency: agency.subdomain });
      throw new HttpException(
        `Too many attempts. Try again in ${minutes} min.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const result = await signIn();
    for (const limiter of this.limiters) await limiter(request, { refund: true });
    return result;
  }

  private async accountKey(
    agency: AgencyRow,
    { email, deviceToken }: { email: string; deviceToken: string | null },
  ): Promise<string> {
    const account = `sign-in:account:${agency.id}:${hashToken(email.toLowerCase())}`;
    if (!deviceToken) return account;
    const deviceHash = hashToken(deviceToken);
    const isKnown = await this.devices.isKnownFor(agency.id, email, deviceHash);
    return isKnown ? `${account}:${deviceHash}` : account;
  }
}

/** Counts one try. Null while there are tries left, otherwise how long to wait. */
async function minutesBlocked(limiter: Limiter, request: FastifyRequest): Promise<number | null> {
  const tally = await limiter(request);
  if (tally.isAllowed || !tally.isExceeded) return null;
  return Math.max(1, Math.ceil(tally.ttlInSeconds / 60));
}
