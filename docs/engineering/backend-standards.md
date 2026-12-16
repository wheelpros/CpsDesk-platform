# Backend standards

Keep Fastify and NestJS transport concerns in controllers. Resolve the current agency, parse inputs with a ZodPipe for normal application routes and delegate to the domain. Use the provider for OAuth protocol handling. Never allow a browser cookie to substitute for a bearer token.

## Workflow

1. Define request and reply schemas under packages/contracts for ordinary endpoints. Validate public replies against role-specific shapes. Keep protocol payloads compliant with their specification.
2. Place authorization and business invariants in the owning service. Use pure functions for repeatable policy. Keep MCP adapters independent from repositories.
3. Perform tenant queries inside repositories. Record durable effects with their audit records in one transaction where consistency requires it. Avoid network calls inside a database lock.
4. Return the normal application error envelope for ordinary API routes. Preserve OAuth errors and MCP challenges on protocol routes. Keep unexpected causes out of public 5xx responses.
5. Include denial and retry tests. Verify duplicate delivery cannot duplicate an effect. Recheck permissions before delayed work and keep sensitive payloads out of queues.

## Contract checks at the HTTP boundary

Use the response received by the caller. Compare it with the parsed shared schema so the test also catches unexpected fields that a parser might silently discard. For example, the [project visibility cases](../../apps/api/test/api/projects/project-visibility.test.ts) check both list and detail responses against distinct staff and client schemas.

| Entry point | What to verify |
| --- | --- |
| [Meeting responses](../../apps/api/test/api/meetings/meeting-responses.test.ts) | Invalid input returns 400, a denied write returns 403, and hidden and missing records return the same 404. A stale write returns 409. Verify the original state after failed requests. |
| [MCP identity](../../apps/api/test/api/isolation/mcp-protocol.test.ts) | A portal cookie alone cannot authenticate the tool. Preserve the 401 bearer challenge, protected resource metadata and no-store header. Check that the text and structured results agree with the approved identity schema. |
| [MCP failures](../../apps/api/test/api/isolation/mcp/resilience.ts) | Withhold the result on audit failure. Check the generic response and verify recovery when storage returns. |

The [exception filter](../../apps/api/src/core/http/error.filter.ts) preserves the HTTP status and hides server error details. Ordinary failures log the event, method, registered route template and status. Pilot and connected-app management failures retain their operation-based event. Use the request logger's correlation ID for investigation. Keep exception objects, raw paths, request data and stack traces out of these events. Exercise both mappings with the [isolated filter tests](../../apps/api/test/unit/core/error-filter.test.ts).
