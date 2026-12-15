# Keep MCP client trust separate from OAuth registration

**Status** Accepted for local Phase 4A–4C on 15 December 2026, based on `6daf30a`. This extends [application identities](0001-oauth-identities.md) and [tenant persistence](0002-oauth-client-storage.md). [Compatibility evidence](../mcp-client-compatibility.md) and [operations](../mcp-registration.md) are separate.

## Decision

Preserve preconfigured clients and support the two reviewed, exact Client ID Metadata Document (CIMD) URLs when enabled. Defer Dynamic Client Registration (DCR). No approved client currently demonstrates a need for a public registration service. RFC 7591 accepts self-asserted metadata. It cannot establish which application a Director approved. A generic callback classifier, arbitrary URL fetcher or signed-client bridge would widen the trust boundary.

- The code-owned catalog in `oauth/profiles/hosted.ts` supplies stable policy IDs, trusted names, a profile version and a single HTTPS origin with literal document and callback paths. Validate the catalog at startup. Separate explicit static bindings in `oauth/clients.ts` retain the two existing null grant references. A new catalog entry alone cannot acquire a legacy grant.
- An exact configured ID resolves locally. Only the two approved URLs can enter the existing CIMD provider flow. SQL snapshots never resolve a URL through the provider adapter. Preserve the internal opaque-ID store and all current tenant, status, digest and identity checks. There is no public route to populate this store.
- Use the public authorization code flow with S256, exact resource, issuer and callback, `none` client authentication, and only `whoami`. Project only the supported grant intersection. Never use document labels for identity or presentation. Ignore key and branding URLs. Keep current canonical persisted digests, including the refresh decision, so active registrations and grants need no rewrite.
- Re-resolve at display and decision. Limit the consent form to self and the single resolved callback origin. Signed-out pages allow self only. The one-use ticket stores a versioned SHA-256 binding of agency, interaction, session, staff account, application, client, registration, security digest, profile version, exact callback, resource, scope, PKCE challenge and Director policy revision. The ten-minute expiry and shared atomic replay guard remain. Grant creation checks the digest and profile version again with the existing locked policy, session and registration checks.
- A profile version change invalidates pending consent. It does not invalidate prior grants by itself. Any future change to trust, permissions or persisted semantics needs an explicit compatibility and revocation decision.

## Consequences

Existing clients retain the same identities, quotas, audit and revocation semantics. Open consent pages spanning a version change can fail closed. Restart authorization in that case. Avoid mixing versions during a future cutover. No schema change, runtime flag, provider upgrade or new scope is required.

Before adding a client, verify the product and edition, URL-only flow, exact metadata and callback ownership, refresh and resource behavior. Review egress, SQL allowlists, Director visibility, cross-agency isolation and rollback. Require explicit owner approval and isolated regression coverage. A client that needs a secret, signed assertions, native callbacks or DCR stays pending until separately designed and approved.
