import { z } from "zod";
import { clientAuth } from "../policy";

const origins = {
  "cpsdesk-chatgpt": "https://chatgpt.com",
  "cpsdesk-claude": "https://claude.ai",
} as const;

// Paths are literal, unencoded segments. No authority, query, wildcard or traversal.
const segment = /^(?:\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*)+$/;
const path = z.string().max(200).regex(segment);
const schema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,64}$/),
  name: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[^\p{Cc}\p{Cf}]+$/u),
  origin: z.enum(Object.values(origins)),
  callbackPath: path,
  documentPath: path,
  profileVersion: z.literal(1),
  auth: z.literal(clientAuth),
});

type HostedProfile = z.input<typeof schema>;

export function trustedProfile(input: unknown) {
  const { id, name, origin, callbackPath, documentPath, profileVersion } = schema.parse(input);
  if (Object.entries(origins).some(([app, expected]) => app === id && origin !== expected))
    throw new Error("Unexpected application origin");
  return Object.freeze({
    applicationId: id,
    name,
    profileVersion,
    documentId: origin + documentPath,
    redirectUri: origin + callbackPath,
  });
}

export const hostedProfiles = [
  {
    id: "cpsdesk-chatgpt",
    name: "ChatGPT",
    origin: origins["cpsdesk-chatgpt"],
    callbackPath: "/connector_platform_oauth_redirect",
    documentPath: "/oauth/client.json",
    profileVersion: 1,
    auth: "none",
  },
  {
    id: "cpsdesk-claude",
    name: "Claude",
    origin: origins["cpsdesk-claude"],
    callbackPath: "/api/mcp/auth_callback",
    documentPath: "/oauth/mcp-oauth-client-metadata",
    profileVersion: 1,
    auth: "none",
  },
] as const satisfies readonly HostedProfile[];
