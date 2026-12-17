import { Injectable, Logger, ForbiddenException, NotFoundException } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { PilotDecision } from "@cpsdesk/contracts";
import type { ApiRequest } from "../../../core/http/api-request";
import { documentProfile } from "../../oauth/cimd/document";
import { OAuthService } from "../../oauth/oauth.service";
import { GrantBindings } from "../../oauth/provider/grant-bindings";
import { ClientsRepository } from "../../oauth/registrations/clients.repository";
import { pilotScope } from "../../oauth/policy";
import { ConsentRepository } from "./consent.repository";
import { RefusalsRepository } from "../grants/refusals.repository";
import { PolicyRepository } from "../policy/policy.repository";

type Flow = { agency: AgencyRow; req: ApiRequest; reply: FastifyReply; id: string };
@Injectable()
export class ConsentService {
  private readonly logger = new Logger(ConsentService.name);
  constructor(
    private oauth: OAuthService,
    private readonly clients: ClientsRepository,
    private tickets: ConsentRepository,
    private bindings: GrantBindings,
    private policy: PolicyRepository,
    private refusals: RefusalsRepository,
  ) {}
  async page(flow: Flow) {
    if (!flow.req.auth) {
      await this.pendingInteraction(flow);
      return;
    }
    const { request, allowed } = await this.interaction(flow);
    return {
      allowed,
      ticket: await this.tickets.issue(request),
      name: flow.req.auth.user.name,
      app: request.client.name,
      callbackOrigin: new URL(request.redirectUri).origin,
    };
  }
  async decide(flow: Flow, body: PilotDecision, actor: Actor) {
    const { provider, request, allowed } = await this.interaction(flow);
    if (!(await this.tickets.consume(request, body.ticket))) throw new ForbiddenException();
    if (body.decision === "deny") {
      this.logger.log({
        event: "oauth_consent",
        decision: "deny",
        applicationId: request.client.applicationId,
      });
      await this.recordRefusal(request.agencyId, request.client.applicationId, actor);
      return { provider, result: { error: "access_denied" as const } };
    }
    if (!allowed) throw new ForbiddenException();
    const { client, accountId } = request;
    const grant = new provider.Grant({ accountId, clientId: client.clientId });
    grant.addResourceScope(request.resource, pilotScope);
    const grantId = await grant.save();
    await this.bindings.bind(
      request.agencyId,
      grantId,
      { sessionId: request.sessionId, accountId, client },
      request.revision,
      actor,
    );
    this.logger.log({
      event: "oauth_consent",
      decision: "allow",
      applicationId: client.applicationId,
    });
    return { provider, result: { login: { accountId }, consent: { grantId } } };
  }
  /** The person's "no" stands even when its record can't be saved. */
  private async recordRefusal(agencyId: string, applicationId: string, actor: Actor) {
    try {
      await this.refusals.record(agencyId, applicationId, actor);
    } catch {
      this.logger.error({ event: "oauth_refusal_not_recorded", applicationId });
    }
  }
  private async pendingInteraction({ agency, req, reply, id }: Flow) {
    const provider = await this.oauth.browserProvider(agency, req);
    const details = await provider.interactionDetails(req.raw, reply.raw).catch(() => {
      throw new NotFoundException("Not found");
    });
    if (details.uid !== id) throw new ForbiddenException();
    return { provider, details };
  }
  private async interaction(flow: Flow) {
    const { agency, req, id } = flow;
    const { provider, details } = await this.pendingInteraction(flow);
    if (req.auth?.user.kind !== "staff") throw new ForbiddenException();
    const { params } = details;
    if (typeof params.client_id === "string" && documentProfile(params.client_id)) {
      const current = await provider.Client.find(params.client_id).catch(() => undefined);
      if (!current) throw new ForbiddenException();
    }
    const client = await this.clients.resolveClient(agency.id, params.client_id);
    if (
      !client ||
      details.session ||
      params.resource !== this.oauth.resource(agency) ||
      params.scope !== pilotScope ||
      params.code_challenge_method !== "S256" ||
      typeof params.code_challenge !== "string" ||
      typeof params.redirect_uri !== "string" ||
      client.redirectUris[0] !== params.redirect_uri
    )
      throw new ForbiddenException();
    const policy = await this.policy.current(agency.id);
    const request = {
      agencyId: agency.id,
      interactionId: id,
      sessionId: req.auth.session.id,
      accountId: req.auth.user.id,
      client,
      redirectUri: client.redirectUris[0],
      resource: params.resource,
      challenge: params.code_challenge,
      revision: policy.revision,
    };
    const allowed = policy.allowed.includes(client.applicationId);
    return { provider, request, allowed };
  }
}
