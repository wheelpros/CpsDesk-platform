import { PilotTraffic } from "../../oauth/traffic";
import { Body, Controller, Get, Post, Req, Res, Param } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { pilotDecision, type PilotDecision } from "@cpsdesk/contracts";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { AgencyService } from "../../agency/agency.service";
import { Public } from "../../../core/auth/auth.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { ConsentService } from "./consent.service";
import { demoLanguageOf } from "../../demo/language/demo-language";
import { consentPage } from "./consent-page";

@Controller("oauth/connect")
export class ConsentController {
  constructor(
    private readonly consent: ConsentService,
    private readonly agencies: AgencyService,
  ) {}

  @Public()
  @PilotTraffic("consent")
  @Get(":id")
  async page(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: ApiRequest,
    @Res() reply: FastifyReply,
    @Param("id") id: string,
  ) {
    const locale =
      demoLanguageOf(req.headers["accept-language"]) ??
      req.auth?.user.locale ??
      agency.defaultLocale;

    const page = await this.consent.page({ agency, req, reply, id });
    if (reply.raw.destroyed || reply.sent) return;
    if (!page) {
      const search = new URLSearchParams({ redirect: "/api/oauth/connect/" + id });
      return reply
        .header("cache-control", "no-store")
        .header("referrer-policy", "no-referrer")
        .redirect("/sign-in?" + search, 302);
    }
    const brand = await this.agencies.brand(agency);
    return consentPage(reply, locale, { ...brand, name: agencyNameIn(agency, locale) }, page);
  }
  @PilotTraffic("consent")
  @Post(":id")
  async decide(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: ApiRequest,
    @Res() reply: FastifyReply,
    @Param("id") id: string,
    @Body(new ZodPipe(pilotDecision)) body: PilotDecision,
    @CurrentActor() actor: Actor,
  ) {
    const { provider, result } = await this.consent.decide({ agency, req, reply, id }, body, actor);
    if (reply.raw.destroyed || reply.sent) return;
    reply.raw.setHeader("Cache-Control", "no-store");
    reply.raw.setHeader("Referrer-Policy", "no-referrer");
    reply.hijack();
    await provider.interactionFinished(req.raw, reply.raw, result);
  }
}
