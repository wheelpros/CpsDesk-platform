# Backend standards

Keep Fastify and NestJS transport concerns in controllers. Resolve the current agency, parse inputs with a ZodPipe for normal application routes and delegate to the domain. Use the provider for OAuth protocol handling. Never allow a browser cookie to substitute for a bearer token.

## Workflow

1. Define request and reply schemas under packages/contracts for ordinary endpoints. Validate public replies against role-specific shapes. Keep protocol payloads compliant with their specification.
2. Place authorization and business invariants in the owning service. Use pure functions for repeatable policy. Keep MCP adapters independent from repositories.
3. Perform tenant queries inside repositories. Record durable effects with their audit records in one transaction where consistency requires it. Avoid network calls inside a database lock.
4. Return the normal application error envelope for ordinary API routes. Preserve OAuth errors and MCP challenges on protocol routes. Keep unexpected causes out of public 5xx responses.
5. Include denial and retry tests. Verify duplicate delivery cannot duplicate an effect. Recheck permissions before delayed work and keep sensitive payloads out of queues.
