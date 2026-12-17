import { z } from "zod";
import { Injectable, Logger } from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { CallOutcome } from "@cpsdesk/contracts";
import type { StaffPrincipal } from "../access/principal";
import { ActivityRepository } from "../activity/activity.repository";
import { CallBudget } from "../limits/call-budget";
import { ToolRegistry } from "../registry/tool-registry";
import { McpService } from "../mcp.service";
import { dispatchMcp } from "./streamable-http";

// Classification only. Protocol validation belongs to the SDK.
const rpcShape = z.object({ method: z.unknown(), params: z.unknown().optional() });
const toolShape = z.object({ name: z.unknown() });

function resultOf(body: string): CallOutcome {
  try {
    const rpc = JSON.parse(body);
    if (rpc?.result?.structuredContent && !rpc.result.isError) return "success";
    return rpc?.error?.code === -32603 ? "failed" : "denied";
  } catch {
    return "failed";
  }
}

@Injectable()
export class CallService {
  private readonly logger = new Logger(CallService.name);
  constructor(
    private readonly history: ActivityRepository,
    private readonly budget: CallBudget,
    private readonly mcp: McpService,
    private readonly registry: ToolRegistry,
  ) {}
  async rejected(agencyId: string, req: FastifyRequest, outcome: "denied" | "failed") {
    const name = this.operation(req);
    if (!name) return;
    const attempt = { requestId: req.id, operation: name, outcome, durationMs: 0 };
    await this.history.record(agencyId, attempt);
  }
  async serve(
    req: FastifyRequest,
    reply: FastifyReply,
    context: { principal: StaffPrincipal; resource: string },
  ) {
    const { principal, resource } = context;
    const name = this.operation(req);
    const start = performance.now();
    const run = () => dispatchMcp(req, reply, { resource, handler: this.mcp.handler(principal) });
    const response = name ? await this.measured(principal, run) : await run();
    if (name) {
      const outcome = response.outcome ?? resultOf(response.body);
      await this.history.record(principal.agencyId, {
        principal,
        requestId: principal.requestId,
        operation: name,
        durationMs: Math.round(performance.now() - start),
        outcome,
      });
      this.logger.log({
        event: "mcp_call",
        operation: name,
        applicationId: principal.applicationId,
        outcome,
      });
    }
    if ("retryAfter" in response) reply.header("Retry-After", String(response.retryAfter));
    if (reply.raw.destroyed || reply.sent) return;
    return reply.code(response.status).type(response.type).send(response.body);
  }
  private operation(req: FastifyRequest) {
    const rpc = rpcShape.safeParse(req.body).data;
    if (rpc?.method !== "tools/call" && req.headers["mcp-method"] !== "tools/call") return;
    return this.registry.recordedName(toolShape.safeParse(rpc?.params).data?.name);
  }
  private async measured(principal: StaffPrincipal, run: () => ReturnType<typeof dispatchMcp>) {
    try {
      const permit = await this.budget.take(principal);
      if (!permit.allowed)
        return {
          status: 429,
          retryAfter: permit.retryAfter,
          type: "application/json",
          body: "{}",
          outcome: "limited" as const,
        };
      try {
        return await run();
      } finally {
        await permit.release();
      }
    } catch {
      return { status: 503, type: "application/json", body: "{}", outcome: "failed" as const };
    }
  }
}
