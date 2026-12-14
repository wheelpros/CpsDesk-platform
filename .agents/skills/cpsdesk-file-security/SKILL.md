---
name: cpsdesk-file-security
description: "Review uploads, previews, downloads and storage keys."
---

# Review uploads, previews, downloads and storage keys

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/security-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Trace the operation through apps/api/src/modules/library and core/storage. Identify the requesting user, tenant and record visibility.
2. Check access before issuing links, bound upload and decoded sizes, verify file signatures, sanitize names and protect signed URLs. Keep keys scoped to the agency.
3. Test permitted and foreign downloads, oversized and malformed files, expired links and cleanup after failed writes using disposable fixtures.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
