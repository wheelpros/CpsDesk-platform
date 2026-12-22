import { closeRedis } from "../realtime/close-redis";
import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { HttpException, HttpStatus } from "@nestjs/common";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { Redis } from "ioredis";
import type { AppConfig } from "../../config";
import { sharedRateLimitStore } from "./rate-limit-store";

/**
 * Headers and rate limits for every route. The API only returns JSON, so
 * its CSP allows nothing at all. Rate-limit counters live in Redis when it
 * is configured, so every API instance shares them.
 */
declare module "fastify" {
  interface FastifyInstance {
    /** Read by the limits on routes that take a password or send a link. */
    signInAttemptLimit: number;
  }
}

export async function registerSecurity(app: NestFastifyApplication, config: AppConfig) {
  app
    .getHttpAdapter()
    .getInstance()
    .decorate("signInAttemptLimit", config.SIGN_IN_ATTEMPTS_PER_15_MIN);
  await app.register(cookie);
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"] },
    },
    crossOriginResourcePolicy: { policy: "same-origin" },
    hsts: config.NODE_ENV === "production",
  });

  const redis = config.REDIS_URL ? connectRedis(config.REDIS_URL) : undefined;
  await app.register(rateLimit, {
    // Budget per client IP; sign-in and other sensitive routes set tighter ones.
    max: config.RATE_LIMIT_PER_MINUTE,
    timeWindow: "1 minute",
    ...(redis && { store: sharedRateLimitStore(redis, "cpsdesk:rate:") }),
    skipOnError: true,
    // Thrown into Nest, so ApiErrorFilter gives it the usual error shape.
    errorResponseBuilder: (_request, context) =>
      new HttpException(
        `Too many requests. Try again in ${context.after}.`,
        HttpStatus.TOO_MANY_REQUESTS,
      ),
  });
  if (redis)
    app
      .getHttpAdapter()
      .getInstance()
      .addHook("onClose", () => closeRedis(redis));
}

function connectRedis(url: string): Redis {
  return new Redis(url, {
    connectTimeout: 500,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
  });
}
