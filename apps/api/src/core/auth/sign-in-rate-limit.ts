import type { FastifyRequest } from "fastify";

/**
 * SIGN_IN_ATTEMPTS_PER_15_MIN tries per address (10 by default), on top of the
 * global limit. Shared by every route that takes a password or sends a link.
 */
export const SIGN_IN_RATE_LIMIT = {
  rateLimit: {
    max: (request: FastifyRequest) => request.server.signInAttemptLimit,
    timeWindow: "15 minutes",
  },
};
