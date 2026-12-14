---
name: cpsdesk-background-jobs
description: "Change BullMQ, notifications or delayed processing."
---

# Change BullMQ, notifications or delayed processing

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/backend-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Review core/jobs/DelayedJobs and the feature delivery path. Identify the job id, tenant, deduplication boundary and retry effects.
2. Use tenant-specific identities and minimal payloads. Recheck current eligibility at execution. Make retries idempotent and bound failures.
3. Test duplicate delivery, restart, cancellation, recipient removal and two agencies. Verify Redis-backed behavior separately from local timers.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
