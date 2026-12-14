import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { PilotDecision } from "@cpsdesk/contracts";
import type { ApiRequest } from "../../core/http/api-request";
import { OAuthService } from "../oauth/oauth.service";
import { GrantBindings } from "../oauth/provider/grant-bindings";
import { registered } from "../oauth/clients";
import { pilotScope } from "../oauth/policy";
import { ConsentRepository } from "./consent.repository";
import { PolicyRepository } from "./policy/policy.repository";

type Flow = { agency: AgencyRow; req: ApiRequest; reply: FastifyReply; id: string };
@Injectable()
export class ConsentService {
  constructor(
    private oauth: OAuthService,
    private tickets: ConsentRepository,
    private bindings: GrantBindings,
    private policy: PolicyRepository,
  ) {}
  async page(flow: Flow) {
    this.oauth.checkHost(flow.agency, flow.req);
    if (!flow.req.auth) return;
    const { app, request, allowed } = await this.interaction(flow);
    return {
      allowed,
      ticket: await this.tickets.issue(request),
      name: flow.req.auth.user.name,
      agency: flow.agency.name,
      app: app.client_name,
    };
  }
  async decide(flow: Flow, body: PilotDecision, actor: Actor) {
    const { provider, app, accountId, request, allowed } = await this.interaction(flow);
    if (!(await this.tickets.consume(request, body.ticket))) throw new ForbiddenException();
    if (body.decision === "deny") return { provider, result: { error: "access_denied" as const } };
    if (!allowed) throw new ForbiddenException();
    const grant = new provider.Grant({ accountId, clientId: app.client_id });
    grant.addResourceScope(this.oauth.resource(flow.agency), pilotScope);
    const grantId = await grant.save();
    await this.bindings.bind(
      request.agencyId,
      grantId,
      { sessionId: request.sessionId, applicationId: app.client_id },
      request.revision,
      actor,
    );
    return { provider, result: { login: { accountId }, consent: { grantId } } };
  }
  private async interaction({ agency, req, reply, id }: Flow) {
    const provider = await this.oauth.browserProvider(agency, req);
    if (req.auth?.user.kind !== "staff") throw new ForbiddenException();
    const details = await provider.interactionDetails(req.raw, reply.raw).catch(() => {
      throw new NotFoundException("Not found");
    });
    const { params } = details;
    const app = registered(params.client_id);
    if (
      !app ||
      details.uid !== id ||
      details.session ||
      params.resource !== this.oauth.resource(agency) ||
      params.scope !== pilotScope ||
      params.code_challenge_method !== "S256" ||
      params.redirect_uri !== app.redirect_uris[0]
    )
      throw new ForbiddenException();
    const policy = await this.policy.current(agency.id);
    const request = {
      agencyId: agency.id,
      interactionId: id,
      sessionId: req.auth.session.id,
      revision: policy.revision,
    };
    const allowed = policy.allowed.includes(app.client_id);
    return { app, provider, accountId: req.auth.user.id, request, allowed };
  }
}
