---
name: mcp-builder
description: "Review MCP transport and OAuth interoperability for CpsDesk."
---

# Review MCP transport and OAuth interoperability for CpsDesk

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/security-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Check the pinned SDK, provider and current official MCP and host documentation. Trace discovery, authorization, consent, token, refresh, revocation and one tool call.
2. Keep the agency resource, staff-only identity, S256, exact callbacks and whoami-only scope and tool. Preserve the MCP_PILOT switch. Distinguish OAuth client identity from application policy.
3. Exercise static clients across replicas, denied consent, stale grants and invalid audiences. Identify vendor tests still pending. Do not expand tools or scopes.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
