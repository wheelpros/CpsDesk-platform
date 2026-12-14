---
name: cpsdesk-error-handling
description: "Map failures to safe HTTP, OAuth and MCP responses."
---

# Map failures to safe HTTP, OAuth and MCP responses

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/backend-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Identify whether the route uses the application error filter, a protocol response or an SDK callback.
2. Keep internal causes in sanitized logs. Preserve identical tenant 404s. Keep protocol status, content type and required headers intact on failure.
3. Exercise validation, denial, missing dependency and unexpected errors. Verify no credential or private record reaches a log or response.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
