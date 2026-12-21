# Directory gateway security

The gateway operator holds credentials on behalf of users. An API token issued by a portal stays within the gateway and that portal. Access and refresh handles issued to a directory are separate opaque values. A handle authenticates the enrollment ID, exact portal hostname, enrollment revision, random connection ID and generation. Reassigning a hostname requires fresh approval. Only the server selects the portal hostname.

| Risk | Control | Verification |
| --- | --- | --- |
| A company reads another company's connection | A restricted PostgreSQL role, forced row security, transaction-local tenant and composite keys | Run the credential tests as connect_app with missing and foreign tenants |
| Storage disclosure or substitution | AES-256-GCM with random IVs and associated data binding the purpose and record identity | Check raw fixture storage and reject mismatched keys |
| Replayed or concurrent grants | Redis GETDEL tickets, locked connection updates, rotation and family invalidation on refresh reuse | Race two refreshes and present a spent token |
| Old approval after suspension | Live enrollment revision and expiration checks | Disable and re-enable while holding an old credential |

Supply a dedicated random 32-byte standard Base64 `CONNECT_ENCRYPTION_KEY` through the secret manager. Never copy it to the database, Redis or logs. Losing or replacing it invalidates all handles and tickets. For a planned rotation, drain requests, disconnect grants, rotate all replicas together and reconnect. Keep Redis private and enforce retention on database backups. Encryption at rest cannot protect credentials on a compromised running gateway.

Access handles last at most 15 minutes. A connection lasts at most 14 days and may end earlier at the company. Upstream refresh is serialized for each connection. Reusing a spent refresh token invalidates the family. The company remains authoritative on every tool invocation.

Startup and health checks reject a role with agency management privileges or inactive connection row security. Redis deletes each consumed ticket and expires unused tickets. Every fifteen minutes each gateway replica runs a tenant-scoped cleanup, deleting up to 500 expired or invalidated credential rows per enrollment. Locked rows are skipped until a later pass. Revocation removes the live record immediately. Old handles are rejected even if the cleanup has yet to run. Monitor cleanup errors and account separately for backup retention.
