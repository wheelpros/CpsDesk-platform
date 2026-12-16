# Security standards

Start with the actor, tenant, operation and permitted resource. Evaluate confidentiality, integrity, availability and auditability for each entry point. A public identifier selects a record. A valid credential and current policy authorize access.

| Boundary | Required checks | Negative evidence |
|---|---|---|
| Host to API | TenantGuard and canonical issuer | Foreign agency and unknown IDs disclose no resource |
| API to storage | Current role, object visibility, withTenant and forced RLS | Direct calls as another agency cannot read or change data |
| Browser to consent | Same session and origin, one-time ticket and policy revision | Stale or repeated approval fails |
| OAuth to MCP | Issuer, resource, client, token, exact grant, consent and active staff | Wrong audience, revoked session or policy reduction prevents use |
| Upload to download | Size, type, safe naming and authorized short-lived links | Invalid upload or foreign object access denied |
| Job to delivery | Tenant, deduplication and current recipient eligibility | Removed recipient receives nothing |

Record safe event categories, correlation IDs and bounded duration metrics. Redact credentials, raw URLs containing sensitive data, cookies, authorization codes, payloads and outputs. Require security-sensitive decisions to fail closed when authoritative state is unavailable. Test against synthetic fixtures.

See the [P6 tenant isolation review](tenant-isolation-review.md) for two-agency permission, audit, notification and delayed delivery checks.
