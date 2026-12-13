import { Controller, Get, Post, Req, Res, Inject, Optional } from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AgencyRow, Db } from "@cpsdesk/db";
import type Provider from "oidc-provider" with { "resolution-mode": "import" };
import { DB } from "../../core/database/database.module";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ProtocolRoute } from "../../core/http/protocol-route";
import { PilotService } from "../oauth/pilot.service";
import { registered } from "../oauth/clients";
import { activeStaff } from "../oauth/staff.repository";
import { identityHandler } from "../profile/whoami.mcp";
import { discoveryPaths } from "./pilot-http";

export const ON_CALL = Symbol("MCP call observer");
@Controller()
export class McpController {
  constructor(
    @Inject(DB) private db: Db,
    private pilot: PilotService,
    @Optional() @Inject(ON_CALL) private onCall?: (signal: AbortSignal) => Promise<void>,
  ) {}
  @ProtocolRoute()
  @Get("mcp")
  async stream(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    await this.pilot.provider(agency, req);
    return reply.code(405).header("Allow", "POST").send();
  }

  @ProtocolRoute()
  @Post("mcp")
  async call(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    const provider = await this.pilot.provider(agency, req);
    const { issuer, resource } = this.pilot;
    const metadata = "/" + discoveryPaths[0];
    reply.header("cache-control", "no-store");
    const bearer = /^Bearer ([\w.-]+)$/i.exec(req.headers.authorization ?? "")?.[1];
    const person = bearer && (await this.resolve(agency.id, bearer, provider));
    if (!person)
      return reply
        .code(401)
        .header("www-authenticate", `Bearer resource_metadata="${issuer}${metadata}"`)
        .send();
    const controller = new AbortController();
    const abort = () => {
      controller.abort();
    };
    reply.raw.once("close", abort);
    const handler = identityHandler(agency.name, person.name, this.onCall);
    try {
      const headers = new Headers();
      for (const key of [
        "accept",
        "content-type",
        "mcp-method",
        "mcp-name",
        "mcp-protocol-version",
      ]) {
        const value = req.headers[key];
        if (typeof value === "string") headers.set(key, value);
      }
      const request = new Request(resource, {
        method: "POST",
        headers,
        body: JSON.stringify(req.body),
        signal: controller.signal,
      });
      const response = await handler.fetch(request);
      const body = await response.text();
      return reply
        .code(response.status)
        .type(response.headers.get("content-type") ?? "text/plain")
        .send(body);
    } finally {
      await handler.close();
      reply.raw.off("close", abort);
    }
  }

  private async resolve(agencyId: string, bearer: string, provider: Provider) {
    const token = await provider.AccessToken.find(bearer);
    if (
      !token ||
      !registered(token.clientId) ||
      token.aud !== this.pilot.resource ||
      token.scope !== "whoami"
    )
      return;
    const grant = await provider.Grant.find(token.grantId);
    if (
      !grant ||
      grant.clientId !== token.clientId ||
      grant.accountId !== token.accountId ||
      grant.getResourceScope(this.pilot.resource) !== "whoami"
    )
      return;
    return activeStaff(this.db, agencyId, token.accountId);
  }
}
