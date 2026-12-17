import { changeFailure, unknownOutcome } from "../changes/change-tools";
import { z } from "zod";
import { Injectable, Logger } from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { CallOutcome } from "@cpsdesk/contracts";
import { resourceOperation } from "../registry/attachments";
import { promptOperation } from "../registry/prompts";
import { readFailure } from "../registry/read-tool";
import type { StaffPrincipal } from "../access/principal";
import { ActivityRepository } from "../activity/activity.repository";
import { CallBudget } from "../limits/call-budget";
import { ToolRegistry } from "../registry/tool-registry";
import { McpService } from "../mcp.service";
import { dispatchMcp } from "./streamable-http";

// Classification only. Protocol validation belongs to the SDK.
const rpcShape = z.object({ method: z.unknown(), params: z.unknown().optional() });
const toolShape = z.object({ name: z.unknown() });

const imageCall = z.object({ arguments: z.object({ imageUrl: z.string() }) });
export function callTimeout(
  name: string | undefined,
  body: unknown,
  p: Pick<StaffPrincipal, "access">,
) {
  if (name === "set_logo" || name === "add_login_slide")
    return p.access.has("branding:write") ? 20_000 : 6000;
  if (name === "set_my_photo") return p.access.has("profile_photo:write") ? 20_000 : 6000;
  if (
    (name === "create_content_draft" || name === "update_content_draft") &&
    p.access.has("content:write") &&
    p.access.has("content_images:write") &&
    imageCall.safeParse(rpcShape.safeParse(body).data?.params).success
  )
    return 20_000;
  return 6000;
}

export function resultOf(body: string, type: string): CallOutcome {
  try {
    // Stateless legacy calls carry the same single JSON-RPC reply in a server-sent event.
    const data = type.startsWith("text/event-stream")
      ? body
          .split(/\r?\n/)
          .find((line) => line.startsWith("data:"))
          ?.slice(5)
      : body;
    if (!data) return "failed";
    const rpc = JSON.parse(data);
    if (
      (rpc?.result?.structuredContent || rpc?.result?.contents || rpc?.result?.messages) &&
      !rpc.result.isError
    )
      return "success";
    if (
      rpc?.result?.isError &&
      [readFailure, changeFailure, unknownOutcome].includes(rpc.result.content?.[0]?.text)
    )
      return "failed";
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
    const timeoutMs = callTimeout(name, req.body, principal);
    const run = () =>
      dispatchMcp(req, reply, { resource, timeoutMs, handler: this.mcp.handler(principal) });
    const response = name ? await this.measured(principal, run, timeoutMs) : await run();
    if (name) {
      const outcome = response.outcome ?? resultOf(response.body, response.type);
      if (!principal.recorded)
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
    const method = rpc?.method ?? req.headers["mcp-method"];
    if (method === "resources/read")
      return resourceOperation(z.object({ uri: z.string() }).safeParse(rpc?.params).data?.uri);
    if (method === "prompts/get")
      return promptOperation(toolShape.safeParse(rpc?.params).data?.name);
    if (rpc?.method !== "tools/call" && req.headers["mcp-method"] !== "tools/call") return;
    return this.registry.recordedName(toolShape.safeParse(rpc?.params).data?.name);
  }
  private async measured(
    principal: StaffPrincipal,
    run: () => ReturnType<typeof dispatchMcp>,
    timeoutMs: number,
  ) {
    try {
      const permit = await this.budget.take(principal, timeoutMs);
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
