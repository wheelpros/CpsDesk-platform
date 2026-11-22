import { randomUUID } from "node:crypto";
import type { IncomingMessage } from "node:http";
import { LoggerModule } from "nestjs-pino";
import type { AppConfig } from "../../config";

const REQUEST_ID = /^[\w-]{8,64}$/;

/** JSON logs with a request id, and never a session cookie or token in them. */
export function loggingModule(config: AppConfig) {
  return LoggerModule.forRoot({
    pinoHttp: {
      level: config.NODE_ENV === "test" ? "silent" : config.LOG_LEVEL,
      transport: config.NODE_ENV === "development" ? { target: "pino-pretty" } : undefined,
      genReqId: (request: IncomingMessage) => {
        const incoming = request.headers["x-request-id"];
        return typeof incoming === "string" && REQUEST_ID.test(incoming) ? incoming : randomUUID();
      },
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
