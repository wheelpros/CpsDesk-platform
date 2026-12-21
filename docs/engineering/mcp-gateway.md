# Connect to CpsDesk from a directory

The public resource is `https://mcp.cpsdesk.com/mcp`. The gateway accepts the two reviewed hosted Claude and ChatGPT metadata documents with public client authentication, an exact redirect, an authorization code and S256 PKCE. It offers no dynamic registration or loopback redirects.

```mermaid
sequenceDiagram
  participant App as Claude or ChatGPT
  participant Gateway as CpsDesk Connect
  participant Portal as Company portal
  App->>Gateway: Discover issuer and authorize
  Gateway->>Gateway: Check client metadata and enrolled hostname
  Gateway->>Portal: Discover issuer and redirect browser with separate PKCE
  Portal->>Portal: Sign in and approve specific areas
  Portal->>Gateway: Issuer, one-time state and authorization code
  Gateway->>Portal: Exchange company code
  Gateway->>App: Separate gateway code and original state
  App->>Gateway: Redeem code with original verifier
  App->>Gateway: MCP request with gateway token
  Gateway->>Portal: Same MCP request with portal token
  Portal-->>App: Response streamed through gateway
```

The two OAuth legs have different issuers, resources, states, verifiers and tokens. The gateway offers identity, core reads and personal changes. It narrows the request to the portal's advertised scopes. The Director's policy, personal approval and current role can reduce it further. Existing direct integrations remain available.

See [security](mcp-gateway-security.md), [enrollment](mcp-gateway-operations.md), [company setup](mcp-release.md) and [registration constraints](mcp-registration.md).

## Finding the right portal

The sign-in form asks only for the CpsDesk hostname. Passwords and approval prompts belong on the company portal. Check the address bar before signing in. If the address is unavailable, verify it with the company administrator. The same message covers unknown, suspended and malformed addresses.

The page follows the browser language in English, Arabic, German, Spanish, French or Italian. Hostnames remain left to right. The build packages only the gateway translations from the web locale folders. The help page shows the shared server address for manual setup.
