import { Injectable } from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { CallOutcome } from "@cpsdesk/contracts";
import type { StaffPrincipal } from "../access/principal";
import { ActivityRepository } from "../activity/activity.repository";
import { CallBudget } from "../limits/call-budget";
import { McpService } from "../mcp.service";
import { dispatchMcp } from "./streamable-http";

function operation(req: FastifyRequest) {
  const rpc = req.body as { method?: unknown; params?: { name?: unknown } } | null;
  if (rpc?.method !== "tools/call" && req.headers["mcp-method"] !== "tools/call") return;
  return rpc?.params?.name === "whoami" ? ("whoami" as const) : ("unknown" as const);
}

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
  constructor(
    private readonly history: ActivityRepository,
    private readonly budget: CallBudget,
    private readonly mcp: McpService,
  ) {}
  async rejected(agencyId: string, req: FastifyRequest, outcome: "denied" | "failed") {
    const name = operation(req);
    if (name) await this.history.record(agencyId, { operation: name, outcome, durationMs: 0 });
  }
  async serve(
    req: FastifyRequest,
    reply: FastifyReply,
    context: { principal: StaffPrincipal; resource: string },
  ) {
    const { principal, resource } = context;
    const name = operation(req);
    const start = performance.now();
    const run = () => dispatchMcp(req, reply, { resource, handler: this.mcp.handler(principal) });
    const response = name ? await this.measured(principal, run) : await run();
    if (name)
      await this.history.record(principal.agencyId, {
        principal,
        operation: name,
        durationMs: Math.round(performance.now() - start),
        outcome: response.outcome ?? resultOf(response.body),
      });
    if (response.status === 429) reply.header("Retry-After", "60");
    return reply.code(response.status).type(response.type).send(response.body);
  }
  private async measured(principal: StaffPrincipal, run: () => ReturnType<typeof dispatchMcp>) {
    try {
      const release = await this.budget.take(principal);
      if (!release)
        return { status: 429, type: "application/json", body: "{}", outcome: "limited" as const };
      try {
        return await run();
      } finally {
        await release();
      }
    } catch {
      return { status: 503, type: "application/json", body: "{}", outcome: "failed" as const };
    }
  }
}
