import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Query,
  Req,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { connectionQuery, type ConnectionQuery } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { OAuthService } from "../../oauth/oauth.service";
import { ConnectionsService } from "./connections.service";

@Controller("me/connected-apps")
export class ConnectionsController {
  constructor(
    private readonly oauth: OAuthService,
    private readonly connections: ConnectionsService,
  ) {}

  @Get()
  @Header("Cache-Control", "no-store")
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Req() req: FastifyRequest,
    @Query(new ZodPipe(connectionQuery)) query: ConnectionQuery,
  ) {
    this.oauth.checkHost(agency, req);
    return this.connections.page(agency.id, session.user, query.page);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  disconnect(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Req() req: FastifyRequest,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ) {
    this.oauth.checkHost(agency, req);
    return this.connections.disconnect(agency.id, session.user, id, actor);
  }
}
