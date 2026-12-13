import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  Param,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import type { FastifyReply } from "fastify";
import type { AgencyRow } from "@cpsdesk/db";
import { pilotDecision, type PilotDecision } from "@cpsdesk/contracts";
import { Public } from "../../core/auth/auth.guard";
import { hashToken, newToken } from "../../core/auth/tokens";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import type { ApiRequest } from "../../core/http/api-request";
import { ZodPipe } from "../../core/http/zod.pipe";
import { PilotService } from "../oauth/pilot.service";
import { bindingKey } from "../oauth/redis-adapter";
import { registered } from "../oauth/clients";
import { demoLanguageOf } from "../demo/demo-language";
import { consentPage } from "./consent-page";

@Controller("oauth/connect")
export class ConsentController {
  constructor(private pilot: PilotService) {}

  @Public()
  @Get(":id")
  async page(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: ApiRequest,
    @Res() reply: FastifyReply,
    @Param("id") id: string,
  ) {
    const provider = await this.pilot.provider(agency, req);
    const locale =
      demoLanguageOf(req.headers["accept-language"]) ??
      req.auth?.user.locale ??
      agency.defaultLocale;
    if (!req.auth) return consentPage(reply, locale);
    const { app } = await this.interaction(provider, req, reply, id);
    const ticket = newToken();
    await this.pilot.redis.set(
      this.key(agency.id, ticket),
      id + ":" + req.auth.session.id,
      "EX",
      600,
    );
    return consentPage(reply, locale, {
      ticket,
      name: req.auth.user.name,
      agency: agency.name,
      app: app.client_name,
    });
  }

  @Post(":id")
  async decide(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: ApiRequest,
    @Res() reply: FastifyReply,
    @Param("id") id: string,
    @Body(new ZodPipe(pilotDecision)) body: PilotDecision,
  ) {
    const provider = await this.pilot.provider(agency, req);
    const { app, accountId } = await this.interaction(provider, req, reply, id);
    const sessionId = req.auth!.session.id;
    const key = this.key(agency.id, body.ticket);
    if ((await this.pilot.redis.getdel(key)) !== id + ":" + sessionId)
      throw new ForbiddenException();
    const won = await this.pilot.redis.set(
      "mcp:" + agency.id + ":decision:" + hashToken(id),
      "1",
      "EX",
      600,
      "NX",
    );
    if (!won) throw new ForbiddenException();
    const finish = async (result: Parameters<typeof provider.interactionFinished>[2]) => {
      reply.raw.setHeader("Cache-Control", "no-store");
      reply.raw.setHeader("Referrer-Policy", "no-referrer");
      reply.hijack();
      await provider.interactionFinished(req.raw, reply.raw, result);
    };
    if (body.decision === "deny") return finish({ error: "access_denied" });
    const grant = new provider.Grant({ accountId, clientId: app.client_id });
    grant.addResourceScope(this.pilot.resource, "whoami");
    const grantId = await grant.save();
    await this.pilot.redis.set(bindingKey(agency.id, grantId), sessionId, "EX", 2592000);
    return finish({ login: { accountId }, consent: { grantId } });
  }

  private key(agency: string, ticket: string) {
    return "mcp:" + agency + ":choice:" + hashToken(ticket);
  }

  private async interaction(
    provider: Awaited<ReturnType<PilotService["provider"]>>,
    req: ApiRequest,
    reply: FastifyReply,
    id: string,
  ) {
    if (req.auth?.user.kind !== "staff") throw new ForbiddenException();
    req.raw.headers["x-forwarded-proto"] = "https";
    req.raw.headers["x-forwarded-host"] = new URL(this.pilot.issuer).host;
    const details = await provider.interactionDetails(req.raw, reply.raw).catch(() => {
      throw new NotFoundException("Not found");
    });
    const app = registered(details.params.client_id);
    if (
      !app ||
      details.uid !== id ||
      details.params.resource !== this.pilot.resource ||
      details.params.scope !== "whoami" ||
      details.params.code_challenge_method !== "S256" ||
      details.params.redirect_uri !== app.redirect_uris[0] ||
      details.session
    )
      throw new ForbiddenException();
    return { app, accountId: req.auth.user.id };
  }
}
