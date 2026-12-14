---
name: senior-backend
description: "Plan a NestJS or Fastify vertical slice."
---

# Plan a NestJS or Fastify vertical slice

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/backend-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Start with the request, response, caller identity and resource ownership. Locate the nearest similar endpoint and tests.
2. Design the service operation, transaction boundary and retries. Keep validation at the edge, persistence in repositories and domain rules reusable across transports.
3. Test the contract at a real API boundary, including wrong agency and unavailable storage. Record latency assumptions and observed results separately.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
