# Persist OAuth client identity within the agency

**Status** Local Phase 2 implementation following [decision 0001](0001-oauth-identities.md) and the [registration plan](../mcp-registration.md).

## Decision

The provider saves clients without an expiry. PostgreSQL owns these identities so it can enforce tenant isolation and serialize approval with revocation. Redis retains expiring provider artifacts, one-time consumption and replay markers. A non-expiring Redis key would lose the foreign key and transactional audit guarantees. A separate registration service would add another consistency boundary.

- The configured ChatGPT and Claude clients continue to resolve from the static registry. Only these mappings use a null grant reference. Other approvals reference the exact registration UUID, agency and policy application. Application policy, budgets and activity remain shared across registrations.
- Only trusted internal code can populate the provider store. The API exposes no registration or management endpoint, performs no metadata fetches and adds no discovery fields. A saved CIMD snapshot cannot resolve a provider client. The two callback allowlists in code and SQL must change together.
- The repository stores the approved callback and refresh choice, a fixed label and a SHA-256 digest of the canonical registration. The digest detects inconsistent reads. Column privileges protect identity and metadata. Exact duplicate writes advance validation time. Conflicting or inactive identities fail closed. A submitted name never establishes vendor identity.
- Approval holds shared locks on policy, staff, session and the concrete client through grant and audit insertion. Grant use verifies the account, provider hash, policy, immutable consent and exact client binding. Each eligible persisted grant lookup updates client last use. Successful tool activity still determines the browser's connection history.
- Suspension and revocation close the registration's grants and record one audit event in the same transaction. A suspended ID can only progress to revoked. Neither state permits reuse. The audit event keeps the internal target UUID, method and affected count without submitted metadata, URLs or credentials.

## Migration and recovery

Keep `MCP_PILOT=false` on every replica during incompatible cutovers. Apply 0058 and 0059 together. The nullable column needs no backfill. Check for legacy applications outside the original pair before upgrading. The grant table needs an exclusive schema lock, constraint validation scans and an index build. Plan the window against actual row counts. The client indexes cover exact lookup, application and status, and age by last use or creation. The grant index bounds per-registration revocation.

On failure leave the pilot disabled and retain both ledgers. Retry transactional migrations after correcting the cause. Older static writers can omit the new column. Older readers cannot enforce concrete bindings. Keep the pilot disabled on rollback until all incompatible grants are revoked and every serving replica enforces the required checks. Preserve Redis replay markers.

## Verification and limits

The DB suite exercises a populated 0057 upgrade, a retry, a legacy insert, duplicate writes, immutable history and tenant isolation as `cps_app`. The API tests exercise synthetic registrations on shared PostgreSQL and Redis, cold issuer startup, approval races, audit failure and denial on both refresh and bearer use.

Revisit eligibility before allowing any external registration. Callback matching alone cannot authenticate a vendor. Require a separate Director decision for unverified clients and fresh validation for document identities. Public registration, hosted-client acceptance and rollout remain outside this change.
