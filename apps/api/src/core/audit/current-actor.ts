import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import { apiRequestOf } from "../http/api-request";

/** Who is making this request, for the audit trail. Browser requests until the AI server arrives. */
export const CurrentActor = createParamDecorator((_: unknown, context: ExecutionContext): Actor => {
  const request = apiRequestOf(context);
  return {
    userId: request.auth?.user.id ?? null,
    via: "browser",
    ipAddress: request.ip,
    requestId: String(request.id),
  };
});
