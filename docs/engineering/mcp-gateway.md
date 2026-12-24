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

The two OAuth legs have different issuers, resources, states, verifiers and tokens. The gateway offers identity and every area a portal can release, taken from the shared contracts. It narrows each request to the scopes that portal advertises and refuses a grant wider than the request, so switching an area on stays each portal's own decision. A connection keeps the areas it was approved with: refreshing never adds one. Deploy the gateway again when a release adds an area, or apps can't ask for it. The Director's policy, personal approval and current role can reduce it further. A company portal with the gateway on accepts these connections only. The portal's own `/api/mcp` endpoint and OAuth discovery stay up because the gateway calls them.

See [security](mcp-gateway-security.md), [enrollment](mcp-gateway-operations.md), [company setup](mcp-release.md), [registration constraints](mcp-registration.md) and the [directory review checklist](mcp-directory-submission.md).

## Managing connections

In **Settings → App access**, Directors choose **ChatGPT** and **Claude** independently. Each platform has one switch, one set of allowed areas and one count of connections. People add `https://mcp.cpsdesk.com/mcp` to the app as a custom connection.

Turning `MCP_GATEWAY` on ends direct connections to that portal. An approval given for them is never carried over, so both platforms show as off until the Director turns them on, and each person then reconnects once through the gateway. See the [company opt-in](mcp-release.md#company-opt-in-for-the-shared-gateway). Turning off a platform ends its connections. Each person must reconnect if it is enabled again.

## Finding the right portal

The sign-in form asks only for the CpsDesk hostname. Passwords and approval prompts belong on the company portal. Check the address bar before signing in. If the address is unavailable, verify it with the company administrator. The same message covers unknown, suspended and malformed addresses.

The page follows the browser language in English, Arabic, German, Spanish, French or Italian. Hostnames remain left to right. The build packages only the gateway translations from the web locale folders. The help page shows the shared server address for manual setup.

## HTTP contract

Publish protected resource metadata at `/.well-known/oauth-protected-resource/mcp` and the issuer at `/.well-known/oauth-authorization-server`. The authorization endpoint accepts the exact hosted document ID, registered callback, resource, S256 challenge, state and requested scopes. The company form accepts a hostname, or a pasted portal address reduced to its hostname, by same-origin POST. The browser receives a separate secure, HTTP-only, SameSite=Lax cookie for each one-time stage. Sign-in tickets expire after ten minutes and a code expires after 90 seconds.

The gateway validates the returning portal issuer, application and enrollment before exchanging the company code. It gives the hosted client a different one-time code. Form-encoded requests to `/oauth/token` redeem it with the original verifier or rotate a refresh token. `/oauth/revoke` invalidates the gateway connection and attempts upstream revocation. If the portal is unreachable, disconnect the grant in the company's Connected Apps settings.

The help page lives at `/`. Set `CONNECT_OPENAI_CHALLENGE` to the publisher's exact plain-text challenge for `/.well-known/openai-apps-challenge`. Leave it unset to serve a 404. The challenge is public and must never be an API key.

The gateway replies with HTTP 503 if an OAuth request is still pending after 8.5 seconds. This leaves 1.5 seconds of the ten-second budget for network overhead. The local timeout test stalls metadata retrieval and measures the real handler deadline. Verify end-to-end timing separately in each hosted client.

## Browser verification

Run `pnpm --filter @cpsdesk/connect test:browser` after installing Playwright Chromium. The browser suite serves local fixtures only. It checks English and Arabic at phone and desktop widths, the first tab stop, keyboard submission, recovery after an unknown company and automated WCAG 2.1 AA scans of the chooser and help page. It runs alongside the portal consent job in CI.
