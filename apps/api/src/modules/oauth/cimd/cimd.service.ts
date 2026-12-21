import { Injectable, Logger } from "@nestjs/common";
import type { Configuration } from "oidc-provider" with { "resolution-mode": "import" };
import { OAuthRedis } from "../provider/oauth-redis";
import { providerMetadata } from "../provider/provider-config";
import { ClientsRepository } from "../registrations/clients.repository";
import { approveDocument, documentProfile } from "./document";
import { DocumentTransport } from "./transport";
import { revalidate } from "./revalidation";

type Feature = NonNullable<NonNullable<Configuration["features"]>["clientIdMetadataDocument"]>;

class VerificationFailure extends Error {
  constructor(readonly reason: "transport" | "invalid_document" | "digest_changed") {
    super("Client verification failed");
  }
}

@Injectable()
export class CimdService {
  private readonly logger = new Logger(CimdService.name);
  constructor(
    private store: OAuthRedis,
    private clients: ClientsRepository,
    private transport: DocumentTransport,
  ) {}

  configuration(agency: string) {
    // The authorization error handler tries Client.find again after a failed lookup.
    const attempted = new WeakSet<object>();
    const feature: Feature = {
      enabled: true,
      ack: "draft-03",
      // The shared cache owns freshness. Never let a provider-local hit extend it.
      cacheDuration: { min: 0, max: 0 },
      allowFetch: (ctx, id) => {
        if (!this.clients.allowsDocument(id) || (ctx && attempted.has(ctx))) return false;
        if (ctx) attempted.add(ctx);
        return true;
      },
      allowClient: async (_, client) => {
        if (!this.clients.allowsDocument(client.clientId)) return false;
        const current = await this.clients.documentState(agency, client.clientId);
        return (
          !!current &&
          client.clientAuthMethod === "none" &&
          client.redirectUris?.length === 1 &&
          client.redirectUris[0] === current.redirectUris[0] &&
          client.grantTypeAllowed("refresh_token") === current.refresh
        );
      },
    };
    const fetch: NonNullable<Configuration["fetch"]> = async (input, init) => {
      if (
        typeof input !== "string" ||
        !this.clients.allowsDocument(input) ||
        init?.method !== "GET"
      )
        throw new Error("Unexpected provider request");
      const signal = AbortSignal.any([
        AbortSignal.timeout(3000),
        ...(init.signal ? [init.signal] : []),
      ]);
      return this.retrieve(agency, input, signal);
    };
    return { feature, fetch };
  }

  private async retrieve(agency: string, id: string, signal: AbortSignal) {
    const start = Date.now();
    const current = () => this.clients.documentState(agency, id);
    try {
      const cache = await revalidate(
        this.store.client,
        agency,
        id,
        signal,
        async () => (await current())?.digest,
        async () => {
          const { body, ttl } = await this.transport.retrieve(id, signal).catch(() => {
            throw new VerificationFailure("transport");
          });
          signal.throwIfAborted();
          const approved = approveDocument(id, body);
          const prior = await current();
          if (!approved || (prior && prior.digest !== approved.digest)) {
            if (prior) await this.clients.deactivate(agency, id, "suspended");
            throw new VerificationFailure(approved ? "digest_changed" : "invalid_document");
          }
          signal.throwIfAborted();
          await this.clients.persist(agency, approved);
          return { digest: approved.digest, ttl };
        },
      );
      const client = await current();
      signal.throwIfAborted();
      if (!client) throw new Error("Missing registration");
      this.logger.log({
        event: "cimd_resolved",
        applicationId: client.applicationId,
        cache,
        durationMs: Date.now() - start,
      });
      return Response.json(providerMetadata(client), { headers: { "cache-control": "no-store" } });
    } catch (error) {
      this.logger.warn({
        reason: error instanceof VerificationFailure ? error.reason : "unavailable",
        event: "cimd_resolution_failed",
        applicationId: documentProfile(id)?.applicationId,
        durationMs: Date.now() - start,
      });
      throw new Error("Client verification failed");
    }
  }
}
