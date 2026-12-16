# Separate OAuth clients from policy applications

**Status** Approved for static-client separation. See [decision 0002](0002-oauth-client-storage.md) for persistence and [decision 0003](0003-mcp-client-trust-and-registration.md) for later trust and registration decisions. These records do not authorize activation.

## Context

The existing two public OAuth IDs happen to equal the two Director policy IDs. A future URL client ID or generated registration would break that assumption. Trusting an arbitrary submitted name or mapping all grants to a vendor label could allow a different client to inherit consent.

## Decision

Use an explicit mapping from exact OAuth client to a stable application profile. Use client identity for protocol equality, callback and grant ownership. Use application identity for Director controls, budgets, labels and activity. A known application alone never establishes an OAuth client. Keep existing static mappings one to one and fail closed on unknowns.

## Options and consequences

Continuing to use one identifier would fragment quotas and policies. A separate service would add a new trust boundary without a scaling need. Keep a small in-process catalog and a lookup boundary. Phase 1 has no database cost and retains old grants. Before enabling multiple clients per profile, add a tenant-bound concrete registration reference and concurrency checks.

## Evidence and rollback

Test both static profiles and use synthetic unequal IDs in unit tests. Enforce exact token and provider-grant identity. Test unknowns, policy changes, replay and disconnection. Revert the isolated source change for Phase 1 rollback. Revisit the binding before introducing persistent clients.
