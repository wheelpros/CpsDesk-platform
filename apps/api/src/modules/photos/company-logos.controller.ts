import { Controller, Get, Param, Res } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { CompanyLogosRepository } from "./company-logos.repository";
import { sendImage } from "./send-image";

@Controller("companies")
export class CompanyLogosController {
  constructor(private readonly logos: CompanyLogosRepository) {}

  @Get(":id/logo")
  async serve(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const logo =
      isUuid(id) && mayView(session.user, id) ? await this.logos.find(agency.id, id) : null;
    if (!logo) throw notFound();
    return sendImage(reply, logo);
  }
}

/** Staff see every company's logo; a client sees their own company's, never another's. */
function mayView(viewer: UserRow, accountId: string): boolean {
  return viewer.kind === "staff" || viewer.clientAccountId === accountId;
}
