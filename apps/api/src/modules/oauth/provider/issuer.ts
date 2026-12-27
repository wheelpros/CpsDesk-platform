import { Logger } from "@nestjs/common";
import type { CimdService } from "../cimd/cimd.service";
import { promisify } from "node:util";
import { generateKeyPair } from "node:crypto";
import type { Redis } from "ioredis";
import { sharedStorage } from "./redis-adapter";
import { providerConfig, providerFeatures } from "./provider-config";
import type { GrantBindings } from "./grant-bindings";
import type { StaffRepository } from "../staff.repository";
import type { ClientsRepository } from "../registrations/clients.repository";

type IssuerOptions = {
  cimd?: CimdService | undefined;
  clients: ClientsRepository;
  agencyId: string;
  issuer: string;
  resource: string;
  scope: string;
  secret: string;
  staff: StaffRepository;
  bindings: GrantBindings;
};

export async function createIssuer(redis: Redis, options: IssuerOptions) {
  const { default: Provider } = await import("oidc-provider");
  const { agencyId, issuer, resource, scope, secret, staff, bindings } = options;
  // Only opaque OAuth credentials cross instances. The pilot never issues ID tokens.
  const { privateKey } = await promisify(generateKeyPair)("rsa", { modulusLength: 2048 });
  const document = options.cimd?.configuration(agencyId);
  const provider = new Provider(issuer, {
    ...providerConfig(secret, options.clients.fixed),
    adapter: await sharedStorage(redis, agencyId, bindings, options.clients),
    jwks: { keys: [{ ...privateKey.export({ format: "jwk" }), kty: "RSA", use: "sig" }] },
    ...(document && { clientAuthMethods: ["none"] as const, fetch: document.fetch }),
    features: {
      ...(await providerFeatures({ resource, scope }, (id) => bindings.revoke(agencyId, id))),
      clientIdMetadataDocument: document?.feature ?? { enabled: false },
    },
    findAccount: async (_, accountId) =>
      (await staff.account(agencyId, accountId))
        ? { accountId, claims: () => ({ sub: accountId }) }
        : undefined,
  });
  const logger = new Logger("OAuthIssuer");
  provider.on("server_error", () => logger.error({ event: "oauth_server_error" }));
  provider.on("grant.error", () => logger.warn({ event: "oauth_grant_denied" }));
  provider.on("authorization.error", () => logger.warn({ event: "oauth_authorization_denied" }));
  provider.proxy = true;
  return provider;
}
