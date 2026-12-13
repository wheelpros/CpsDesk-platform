import type { ExecutionContext } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyRequest } from "fastify";
import type { ActiveSession } from "../auth/sessions/session.service";

/** What the guards attach to a request as it passes through them. */
export type ApiRequest = FastifyRequest & {
  agency?: AgencyRow;
  auth?: ActiveSession;
};

export const apiRequestOf = (context: ExecutionContext) =>
  context.switchToHttp().getRequest<ApiRequest>();
