---
name: mcp-builder
description: "Review MCP transport and OAuth interoperability for CpsDesk."
---

# Review MCP transport and OAuth interoperability for CpsDesk

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/security-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Check the pinned SDK, provider and current official MCP and host documentation. Trace discovery, authorization, consent, token, refresh, revocation and one tool call.
2. Keep the agency resource, staff-only identity, S256, and exact callbacks. Follow [decision 0006](../../../docs/engineering/decisions/0006-mcp-access-by-area.md) for access areas and tools. The [release guide](../../../docs/engineering/mcp-release.md) says which areas are on. Preserve the MCP_PILOT switch. Distinguish OAuth client identity from application policy.
3. Exercise static clients across replicas, denied consent, stale grants and invalid audiences. Identify vendor tests still pending. Check each area with the release, Director, approval and permission limits closed in turn. Release an area only when the owner has approved it, together with its tools and cross-agency cases.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
