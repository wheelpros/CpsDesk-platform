import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import type { ApiError } from "@cpsdesk/contracts";
import type { FastifyReply } from "fastify";

const CODES: Record<number, string> = {
  400: "bad_request",
  401: "unauthorized",
  403: "forbidden",
  404: "not_found",
  409: "conflict",
  410: "gone",
  413: "payload_too_large",
  415: "unsupported_media_type",
  429: "too_many_requests",
};

/** Every error leaves in one shape, and server faults never leak details. */
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= 500) {
      const route = reply.request.routeOptions;
      if (
        route.config.pilotOperation ||
        route.url?.includes("/connected-apps") ||
        route.url === "/api/audit-events/ai/activity"
      ) {
        this.logger.error({
          event: "mcp_request_failed",
          operation: route.config.pilotOperation ?? "management",
          status,
        });
      } else {
        // Only the registered route template is safe here. Exceptions can contain request data.
        this.logger.error({
          event: "api_request_failed",
          method: route.method,
          route: route.url,
          status,
        });
      }
    }
    if (reply.sent || reply.raw.destroyed) return;

    const body: ApiError = {
      error: {
        code: (status < 500 && codeOf(exception)) || CODES[status] || "internal_error",
        message: status >= 500 ? "Something went wrong" : messageOf(exception),
      },
    };
    void reply.status(status).send(body);
  }
}

function messageOf(exception: unknown): string {
  if (!(exception instanceof HttpException)) return "Request failed";
  const response = exception.getResponse();
  if (typeof response === "string") return response;
  const message = (response as { message?: unknown }).message;
  return Array.isArray(message) ? String(message[0]) : String(message ?? exception.message);
}

/** A more specific code an exception carries, like { code: "meeting_clash" }, so pages can tell two 409s apart. */
function codeOf(exception: unknown): string | undefined {
  if (!(exception instanceof HttpException)) return undefined;
  const response = exception.getResponse();
  if (typeof response !== "object" || response === null) return undefined;
  const code = (response as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}
