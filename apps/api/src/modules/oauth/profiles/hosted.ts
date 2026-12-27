import { z } from "zod";
import { clientAuth } from "../policy";

// Reviewed pairs must also pass the SQL identity and metadata constraints in 0058 and 0077.
// A new document alone never grants ownership of an application or its callback.
const endpoints = {
  "cpsdesk-chatgpt": {
    origin: "https://chatgpt.com",
    callbackPath: "/connector_platform_oauth_redirect",
    documentPath: "/oauth/client.json",
  },
  "cpsdesk-claude": {
    origin: "https://claude.ai",
    callbackPath: "/api/mcp/auth_callback",
    documentPath: "/oauth/mcp-oauth-client-metadata",
  },
  "gateway-claude": {
    origin: "https://mcp.cpsdesk.com",
    callbackPath: "/oauth/callback/claude",
    documentPath: "/oauth/claude.json",
  },
  "gateway-chatgpt": {
    origin: "https://mcp.cpsdesk.com",
    callbackPath: "/oauth/callback/chatgpt",
    documentPath: "/oauth/chatgpt.json",
  },
} as const;

// Paths are literal, unencoded segments. No authority, query, wildcard or traversal.
const path = z
  .string()
  .max(200)
  .regex(/^(?:\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*)+$/);
const schema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,64}$/),
  name: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[^\p{Cc}\p{Cf}]+$/u),
  origin: z.enum(Object.values(endpoints).map(({ origin }) => origin)),
  callbackPath: path,
  documentPath: path,
  profileVersion: z.literal(1),
  auth: z.literal(clientAuth),
});

export function isGateway(id: string) {
  return id === "gateway-claude" || id === "gateway-chatgpt";
}

/** People connect one way: through the shared gateway where it is on, otherwise straight here. */
export function acceptsApplication(id: string, gatewayEnabled: boolean) {
  return isGateway(id) === gatewayEnabled;
}

function activate(id: keyof typeof endpoints, name: string) {
  return Object.freeze({
    id,
    name,
    ...endpoints[id],
    profileVersion: 1,
    auth: clientAuth,
  } as const);
}

export const hostedProfiles = Object.freeze([
  activate("cpsdesk-chatgpt", "ChatGPT"),
  activate("cpsdesk-claude", "Claude"),
  activate("gateway-claude", "Claude"),
  activate("gateway-chatgpt", "ChatGPT"),
] as const);

export function trustedProfile(input: unknown) {
  const { id, name, origin, callbackPath, documentPath, profileVersion } = schema.parse(input);
  const pin = hostedProfiles.find((profile) => profile.id === id);
  if (
    pin &&
    (pin.origin !== origin ||
      pin.callbackPath !== callbackPath ||
      pin.documentPath !== documentPath ||
      pin.name !== name)
  )
    throw new Error("Unexpected application identity");
  return Object.freeze({
    applicationId: id,
    name,
    profileVersion,
    documentId: origin + documentPath,
    redirectUri: origin + callbackPath,
  });
}
