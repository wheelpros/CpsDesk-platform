// Sanitized public document shapes observed 2026-12-15. Never perform a live lookup in tests.
const common = {
  client_name: "Untrusted label",
  grant_types: [
    "authorization_code",
    "refresh_token",
    "urn:ietf:params:oauth:grant-type:jwt-bearer",
  ],
  response_types: ["code"],
};

export const hostedDocuments = {
  ChatGPT: {
    ...common,
    client_id: "https://chatgpt.com/oauth/client.json",
    client_uri: "https://chatgpt.com/",
    redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
    logo_uri: "https://example.test/logo.png",
    token_endpoint_auth_method: "private_key_jwt",
    token_endpoint_auth_methods_supported: ["none", "private_key_jwt"],
    token_endpoint_auth_signing_alg: "RS256",
    jwks_uri: "https://chatgpt.com/oauth/jwks.json",
  },
  Claude: {
    ...common,
    client_id: "https://claude.ai/oauth/mcp-oauth-client-metadata",
    client_uri: "https://claude.ai",
    redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
    token_endpoint_auth_method: "none",
  },
};
