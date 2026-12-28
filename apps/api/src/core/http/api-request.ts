import type { ExecutionContext } from "@nestjs/common";
import type { DemoCounter } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyRequest } from "fastify";
import type { ActiveSession } from "../auth/sessions/session.service";

/** What the guards attach to a request as it passes through them. */
export type ApiRequest = FastifyRequest & {
  agency?: AgencyRow;
  auth?: ActiveSession;
  /** In a visitor's copy of the demo: what this change counts as. */
  demoCount?: { count: "added" | "deleted"; counter: DemoCounter };
};

export const apiRequestOf = (context: ExecutionContext) =>
  context.switchToHttp().getRequest<ApiRequest>();
