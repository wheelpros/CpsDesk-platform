# Architecture

One deployment serves isolated agencies. A request enters the NestJS API through Fastify. TenantGuard resolves the agency from the host. The appropriate credential determines the actor. A domain service applies permissions, then a repository uses withTenant to perform the agency operation. Browser permissions guide display. The server makes the final decision.

## Dependency direction

- Web features import presentation primitives, shared contracts, theme and permission packages. Never import database or API implementation code into the browser.
- API controllers and MCP adapters call domain services. Avoid direct repository access in protocol adapters. Keep protocol-specific status codes at the edge.
- Repositories use query helpers from @cpsdesk/db. Put shared pure permission decisions in packages/permissions. Keep transport types and schemas in packages/contracts.
- Workers in the API resolve the agency explicitly. A queued action can outlive a role, record or session. Recheck eligibility before the effect.

See the [module ownership and dependency review](module-boundaries.md) for the diagrams and migration sequence. Follow the [tenant query decision](decisions/0004-tenant-query-ownership.md) when sharing a transaction.

See [menu permission lifetime](decisions/0005-menu-permissions.md) for request-scoped badge reads, browser cache isolation and the local P10 measurements.

## Make a durable decision

For changes crossing module, security or persistence boundaries record context, options, chosen owner, trade-offs, rollback and observable acceptance criteria in decisions/. Start with an existing module unless a separate lifecycle justifies another boundary. Cite real dependencies and measured load when proposing new services.

## Directory connections

The [directory gateway](decisions/0008-directory-gateway.md) has its own database and Redis. Its [company registry](mcp-gateway-operations.md) maps a hostname to a gateway enrollment. That ID has no standing inside a portal. TenantGuard on the destination still resolves the portal agency from its own host, and its OAuth grant and permission checks are authoritative.

The [shared Google sign-in](decisions/0009-shared-google-sign-in.md) in `apps/login` holds the Google client for every portal and stores nothing. It tells a portal who signed in with Google. The portal decides whether that person has an account.

The [sales desk](decisions/0011-sales-desk.md) runs the portal's images with `SALES_DESK` on and a database of its own. It keeps the people who asked for a demo, and asks the demo site's server to make, extend and delete their demos.
