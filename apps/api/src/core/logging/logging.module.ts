import { LoggerModule } from "nestjs-pino";
import type { AppConfig } from "../../config";

/** JSON logs with a request id, and never a session cookie or token in them. */
export function loggingModule(config: AppConfig) {
  return LoggerModule.forRoot({
    pinoHttp: {
      level: config.NODE_ENV === "test" ? "silent" : config.LOG_LEVEL,
      transport: config.NODE_ENV === "development" ? { target: "pino-pretty" } : undefined,
      // Fastify assigned it already (assignRequestId in app.ts); this reads it back.
      genReqId: (request) => String(request.headers["x-request-id"]),
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          'res.headers["set-cookie"]',
          "req.body.password",
          "req.body.currentPassword",
          "req.body.newPassword",
        ],
        censor: "[redacted]",
      },
      customProps: (request) => ({ host: request.headers.host }),
    },
  });
}
