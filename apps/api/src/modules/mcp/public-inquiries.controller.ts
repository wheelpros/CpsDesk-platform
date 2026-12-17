import { Controller, Get, Post, Req, Res } from "@nestjs/common";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { publicInquiryOperations, type CallOutcome } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ProtocolRoute } from "../../core/http/protocol-route";
import { PublicInquiryTools } from "../inquiries/public/public-inquiry.mcp";
import type { InquiryCall } from "../inquiries/public/inquiry-submission.service";
import { OAuthService } from "../oauth/oauth.service";
import { OAuthRedis } from "../oauth/provider/oauth-redis";
import { PilotTraffic } from "../oauth/traffic";
import { ActivityRepository } from "./activity/activity.repository";
import { retryAfter } from "./limits/ingress";
import { resultOf } from "./transport/call.service";
import { dispatchMcp } from "./transport/streamable-http";

const rpc = z.object({ method: z.string(), params: z.unknown().optional() });
const params = z.object({ name: z.unknown().optional(), uri: z.unknown().optional() });
function operationOf(req: FastifyRequest) {
  const body = rpc.safeParse(req.body).data;
  const method = body?.method ?? req.headers["mcp-method"];
  const data = params.safeParse(body?.params).data;
  if (method === "resources/read")
    return typeof data?.uri === "string" && data.uri.startsWith("cpsdesk://inquiry/")
      ? "get_inquiry"
      : "unknown";
  if (method === "prompts/get")
    return data?.name === "answer_inquiry" ? "answer_inquiry" : "unknown";
  if (method === "tools/call")
    return (
      publicInquiryOperations.find((n) => n !== "answer_inquiry" && n === data?.name) ?? "unknown"
    );
}

// Separate server and tool catalogue. No portal session or bearer grant is consulted.
@Controller("mcp/public")
export class PublicInquiriesController {
  constructor(
    private readonly oauth: OAuthService,
    private readonly redis: OAuthRedis,
    private readonly tools: PublicInquiryTools,
    private readonly history: ActivityRepository,
  ) {}

  @PilotTraffic("publicInquiries")
  @ProtocolRoute()
  @Get()
  stream(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    this.oauth.checkHost(agency, req, true);
    return reply.code(405).header("Allow", "POST").send();
  }

  @PilotTraffic("publicInquiries")
  @ProtocolRoute()
  @Post()
  async serve(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    const operation = operationOf(req);
    const call: InquiryCall = { agency, requestId: req.id, start: performance.now() };
    const record = async (outcome: CallOutcome) => {
      if (operation && !call.recorded)
        await this.history.record(agency.id, {
          requestId: req.id,
          operation,
          outcome,
          confirmationId: call.confirmationId,
          durationMs: Math.round(performance.now() - call.start),
        });
    };
    try {
      this.oauth.checkHost(agency, req);
    } catch (error) {
      await record("denied");
      throw error;
    }
    let response: Awaited<ReturnType<typeof dispatchMcp>>;
    try {
      if (operation === "submit_inquiry_response" || operation === "prepare_inquiry_submission") {
        const bucket =
          operation === "submit_inquiry_response" ? "inquirySubmission" : "inquiryPreparation";
        const seconds = await retryAfter(this.redis.client, agency.id, bucket, req.ip);
        if (seconds) {
          await record("limited");
          return reply.code(429).header("Retry-After", String(seconds)).send();
        }
      }
      const handler = createMcpHandler(
        () => {
          const server = new McpServer({ name: "cpsdesk-public-inquiries", version: "1.0.0" });
          this.tools.register(server, call);
          return server;
        },
        { responseMode: "json", legacy: "stateless" },
      );
      response = await dispatchMcp(req, reply, {
        resource: this.oauth.resource(agency) + "/public",
        handler,
      });
    } catch (error) {
      await record("failed");
      throw error;
    }
    await record(response.outcome ?? resultOf(response.body, response.type));
    if (reply.raw.destroyed || reply.sent) return;
    return reply.code(response.status).type(response.type).send(response.body);
  }
}
