---
name: senior-secops
description: "Review operational resilience, telemetry and security controls."
---

# Review operational resilience, telemetry and security controls

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/security-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Map each security event to an owner, safe fields, retention and alert action. Inspect logging redaction and the relevant CI checks.
2. Bound event volume and label cardinality. Plan dependency outage behavior and a scoped recovery sequence preserving historical events.
3. Verify sanitized failure records using synthetic data. Check alert usefulness, rollback and absence of credentials in fixtures and logs.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
