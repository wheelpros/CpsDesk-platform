import { clientAuth, grantTypes, providerRoutes } from "../policy";
export const protectedMetadata = ".well-known/oauth-protected-resource/api/mcp";
export const resourcePaths = [protectedMetadata, ".well-known/oauth-protected-resource"];
export const serverMetadata = ".well-known/oauth-authorization-server";
export const discoveryPaths = [...resourcePaths, serverMetadata];

export function resourceDocument(issuer: string, resource: string, scope: string) {
  return {
    resource,
    authorization_servers: [issuer],
    scopes_supported: scope.split(" "),
    bearer_methods_supported: ["header"],
  };
}
export function serverDocument(issuer: string, scope: string, cimd = false) {
  return {
    issuer,
    ...(cimd && { client_id_metadata_document_supported: true }),
    authorization_endpoint: issuer + providerRoutes.authorization,
    token_endpoint: issuer + providerRoutes.token,
    revocation_endpoint: issuer + providerRoutes.revocation,
    token_endpoint_auth_methods_supported: [clientAuth],
    revocation_endpoint_auth_methods_supported: [clientAuth],
    grant_types_supported: grantTypes,
    response_types_supported: ["code"],
    scopes_supported: scope.split(" "),
    code_challenge_methods_supported: ["S256"],
    authorization_response_iss_parameter_supported: true,
  };
}
