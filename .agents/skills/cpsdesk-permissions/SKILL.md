---
name: cpsdesk-permissions
description: "Change staff, Director or client access rules."
---

# Change staff, Director or client access rules

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/security-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Read packages/permissions/src/decide.ts and the server action. List allowed and denied roles, resource visibility and consent ceilings.
2. Enforce permissions server-side, then mirror visibility in the UI. Re-evaluate active staff and current policy on use. Keep client and staff outputs distinct.
3. Test direct API access, revoked roles, stale UI, cross-tenant requests and the permitted path. Confirm prior consent cannot grow after a promotion.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
