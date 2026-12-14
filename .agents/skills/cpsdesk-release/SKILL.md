---
name: cpsdesk-release
description: "Prepare a CpsDesk CI, image, migration or rollback review."
---

# Prepare a CpsDesk CI, image, migration or rollback review

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/code-review-checklist.md). Stay within the requested scope and preserve unrelated edits.

1. Read .github/workflows/ci.yml and deployment guidance. Record revision, images, migration prerequisites, flags and owner scope.
2. Plan compatible ordering and rollback. Check API and web independently, preserve audit history and avoid flushing shared Redis. Keep production actions behind explicit owner approval.
3. Report actual CI evidence, outstanding checks, stop conditions and recovery validation. Never infer rollout permission from approval to implement.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
