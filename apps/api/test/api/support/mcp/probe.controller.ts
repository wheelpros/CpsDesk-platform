import { UseGuards, Body, Param } from "@nestjs/common";
import { AuthGuard, CurrentSession } from "../../../../src/core/auth/auth.guard";
import type { ActiveSession } from "../../../../src/core/auth/sessions/session.service";
import { OriginGuard } from "../../../../src/core/http/origin.guard";
import {
  Controller,
  Get,
  Post,
  Req,
  Res,
  Inject,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AgencyRow, Db } from "@cpsdesk/db";
import type Provider from "oidc-provider" with { "resolution-mode": "import" };
import { DB } from "../../../../src/core/database/database.module";
import { CurrentAgency } from "../../../../src/core/tenancy/tenant.guard";
import { clientId, issuer, resource } from "./oauth/issuer";
import { activeStaff } from "./oauth/staff.repository";
import { identityHandler } from "./whoami.mcp";

export const ON_CALL = Symbol("observe cancellation");
export const PROVIDER = Symbol("disposable issuer");
const metadata = "/.well-known/oauth-protected-resource/api/mcp";

@Controller()
export class ProbeController {
  constructor(
    @Inject(ON_CALL) private onCall: (signal: AbortSignal) => Promise<void>,
    @Inject(DB) private db: Db,
    @Inject(PROVIDER) private provider: Provider,
  ) {}

  @Get(metadata)
  discover(@CurrentAgency() agency: AgencyRow) {
    if (agency.subdomain !== "acme") throw new NotFoundException();
    return { resource, authorization_servers: [issuer], scopes_supported: ["whoami"] };
  }

  @Post("/interaction/:id")
  @UseGuards(OriginGuard, AuthGuard)
  async decide(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body("decision") decision: string,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    if (
      agency.subdomain !== "acme" ||
      req.headers.origin !== issuer ||
      session.user.kind !== "staff"
    )
      throw new ForbiddenException();
    const details = await this.provider.interactionDetails(req.raw, reply.raw);
    if (
      details.uid !== id ||
      details.params.client_id !== clientId ||
      details.params.resource !== resource ||
      details.params.scope !== "whoami"
    )
      throw new ForbiddenException();
    const accountId = session.user.id;
    if (details.session && details.session.accountId !== accountId) throw new ForbiddenException();
    const finish = async (result: Parameters<Provider["interactionFinished"]>[2]) => {
      reply.hijack();
      await this.provider.interactionFinished(req.raw, reply.raw, result);
    };
    if (decision !== "allow") return finish({ error: "access_denied" });
    if (details.prompt.name === "login") return finish({ login: { accountId } });
    if (details.prompt.name !== "consent" || !details.session) throw new ForbiddenException();
    const grant = new this.provider.Grant({ accountId, clientId });
    grant.addResourceScope(resource, "whoami");
    return finish({ consent: { grantId: await grant.save() } });
  }

  @Post("/api/mcp")
  async call(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    if (agency.subdomain !== "acme") throw new NotFoundException();
    if (req.headers.origin !== undefined && req.headers.origin !== issuer)
      throw new ForbiddenException();
    reply.header("cache-control", "no-store");
    const bearer = /^Bearer ([\w.-]+)$/i.exec(req.headers.authorization ?? "")?.[1];
    const person = bearer && (await this.resolve(agency.id, bearer));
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

  private async resolve(agencyId: string, bearer: string) {
    const token = await this.provider.AccessToken.find(bearer);
    if (!token || token.clientId !== clientId || token.aud !== resource || token.scope !== "whoami")
      return;
    const grant = await this.provider.Grant.find(token.grantId);
    if (
      !grant ||
      grant.clientId !== clientId ||
      grant.accountId !== token.accountId ||
      grant.getResourceScope(resource) !== "whoami"
    )
      return;
    return activeStaff(this.db, agencyId, token.accountId);
  }
}
