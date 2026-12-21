# MCP client compatibility

## Shared directory gateway

Run the [demo cases](mcp-directory-submission.md) through the shared URL separately from any direct portal tests. Record one row per tool and client once observed, including denials and timeouts. An earlier direct connection cannot establish gateway interoperability.

| Client | Build and date | Sign-in and refresh | Tool results and timing | Isolation and disconnect |
| --- | --- | --- | --- | --- |
| Hosted Claude | Pending | Pending | Pending | Pending |
| ChatGPT | Pending | Pending | Pending | Pending |

## Earlier direct client evidence

Evidence reviewed 15 December 2026 at `6daf30a`. Public documentation and metadata establish possible flows. Local fixtures exercise CpsDesk. No live account or vendor connection was tested.

The [MCP 2026-07-28 registration specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration) prefers a configured client and recommends CIMD for automatic registration. [DCR is deprecated](https://modelcontextprotocol.io/specification/2026-07-28/deprecated). The earliest eligible removal revision is 2027-07-28. This is not a scheduled removal. See [decision 0003](decisions/0003-mcp-client-trust-and-registration.md).

| Product              | Public evidence                                                                                                                                                                                                                                                        | CpsDesk decision and remaining proof                                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ChatGPT              | [Auth guide](https://developers.openai.com/plugins/build/auth) and [document](https://chatgpt.com/oauth/client.json). The singular auth field prefers private_key_jwt. The supported methods include none.                                                             | Keep static and opt-in CIMD. Verify the hosted client selects none, sends the exact resource and accepts the issuer on approval and denial.                        |
| Hosted Claude        | [Connector auth](https://claude.com/docs/connectors/building/authentication) and [document](https://claude.ai/oauth/mcp-oauth-client-metadata). Public authentication is none.                                                                                         | Keep static and opt-in CIMD. Verify CIMD selection with no registration endpoint and the stable callback. Claude Code and loopback flows are outside this profile. |
| Gemini               | [Consumer apps](https://gemini.google/overview/apps/) do not establish a user-supplied remote MCP OAuth flow. [Gemini CLI v0.73.0](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/mcp/oauth-provider.ts) uses DCR without a configured ID. | No profile. CLI registration and native callback needs are separate from consumer support. Recheck the target version before considering a separate exception.     |
| Grok                 | [Custom connectors](https://docs.grok.com/grok/connectors) document the product feature. Automatic OAuth client identification and exact callback ownership remain unverified.                                                                                         | No profile. Obtain client-side evidence of registration, resource, callback and refresh behavior. The xAI developer API cannot establish consumer behavior.        |
| Meta Muse at muse.ai | [Meta's Poppy introduction](https://muse.ai/blog/poppy-personal-agent-protocol) and [Personal Agent Protocol 1.0](https://personalagentprotocol.org/docs/1.0/spec) describe signed client authentication with private_key_jwt and different resource handling.         | No profile. DCR alone cannot satisfy those requirements. Any change to authentication, key handling or resource semantics requires its own review.                 |

## Local evidence and hosted acceptance

The sanitized ChatGPT and Claude fixtures use the observed grant and authentication fields with substitute display data. Tests pin refresh and code-only digests for each. Extra JWT grants and key URLs confer no capabilities. See [exact callback pairs and switch behavior](mcp-registration.md).

For each supported hosted product, future testing requires separate approval, an eligible vendor account and an approved pilot agency with the application enabled by a Director.

1. Add the agency MCP URL without supplying credentials. Check the issuer, protected resource, S256, none, CIMD advertisement and the exact document used. Stop if the host requires registration, a different callback or a secret.
2. Check staff identity, application and agency. Deny first. Verify the exact callback, state and issuer, access denied and no code. Restart and allow. Check the returned issuer and a successful code exchange.
3. List only `whoami` and invoke it. Confirm the agency, display name and capability. Check refresh rotation and old-token rejection when refresh is offered. Confirm foreign-agency and disabled-policy failures.
4. Disconnect. Require denial of refresh and the next tool call. Reconnect with fresh consent. Repeat separately for the preconfigured ID if supported. Record product version, date and outcomes without credentials, authorization URLs, tokens or codes. Keep hosted results pending until observed.

## Phase 4G acceptance record

The reconstructed Phase 4D–4G plan covers local behavior and documents where a vendor decision is still needed. The mock document URLs used for negative tests are synthetic. They are never discovery candidates or evidence that a vendor publishes metadata.

| Product and edition     | Local outcome                                                                                                                                   | First check in a separately approved vendor session                                                                                                                    | Stop condition                                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| ChatGPT hosted          | Allow and deny, exact callback, code exchange, `whoami`, refresh rotation and suspension tested with fixture data. Static ID remains available. | Add only the agency URL. Establish which public authentication method the host chooses despite its singular signed-auth field. Check response issuer on both outcomes. | Host requests a secret, uses signed assertions only, omits the resource or uses a different callback.         |
| Claude hosted           | Both identities tested. Disabling CIMD removes its discovery flag and blocks its bearer while static access continues.                          | Create a new connector without a client ID. Verify exact document selection and `none` without a registration endpoint. Repeat after disconnect.                       | Requires DCR, a different callback, native loopback or an unapproved identity.                                |
| Gemini consumer and CLI | Neither edition is enrolled. Unknown document IDs fail before transport.                                                                        | Establish a consumer custom URL flow independently. For CLI, record the exact version, configured-ID support and callback type.                                        | Only CLI/API evidence exists for the consumer request, or a client needs automatic DCR or loopback callbacks. |
| Grok consumer           | No active profile. Synthetic URL rejected before transport.                                                                                     | Obtain product-specific OAuth documentation and verify the exact client ID, callback owner, PKCE, resource and token method.                                           | Only developer API evidence exists, or registration and callback ownership remain unclear.                    |
| Meta Muse at muse.ai    | No active profile. Synthetic URL and signed-only credentials rejected.                                                                          | Determine whether Muse offers a distinct public remote MCP flow compatible with the agency resource.                                                                   | A signed Poppy client or resource translation is required. This needs a separate architecture decision.       |

For an eligible host continue through the four hosted steps above. For a blocked product stop before sign-in. Document the unmet requirement and product version. A blocked result is a successful local denial and leaves vendor interoperability unverified.

### Local checks before Phase 5

| Control             | Evidence and expected outcome                                                                                                                                                                                                                             |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enrollment          | `client-registry.test.ts` and `hosted-compatibility.test.ts` protect exact paths, trusted labels, auth and all four persisted digest variants. The only active applications remain ChatGPT and Claude.                                                    |
| Tenant and Director | `mcp-recovery.test.ts` and `mcp/director.ts` exercise separate agency stores, disabled hosts, staff roles, bearer denial, no-store responses and strict status projection. Reading status cannot fetch, repair or reactivate a client.                    |
| Recovery            | `mcp-cimd-drift.test.ts`, `mcp-persistence.test.ts` and `mcp-recovery.test.ts` distinguish upstream failure from trust drift, retain the binding after a display change, refuse stale approvals, audit retirement once and require fresh static approval. |
| Closed registration | Both registration features stay disabled and discovery omits registration. Requests to public registration paths get 404 in both CIMD modes.                                                                                                              |
| Rollback            | `mcp-cimd.test.ts` and `mcp-recovery.test.ts` verify disabled and master-off issuers, deny a suspended ID despite warm cache and policy changes, and retain ordinary authenticated browser access.                                                        |
| User experience     | Local Chromium consent and Connected Apps journeys cover desktop and phone, six languages, accessibility, status distinct from policy, and retry without losing a pending edit. The settings journeys use simulated connector replies.                    |

### Remaining release risks

| Priority | Owner                 | Evidence still required                                                                                                                                             |
| -------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High     | Integration owner     | Real hosted client negotiation, account availability, exact callbacks, revocation and reconnect for each supported host.                                            |
| High     | Platform and security | Verify outbound origin restrictions, TLS and internal-address denial in the actual network before enabling CIMD. A test fixture cannot establish these controls.    |
| Medium   | Backend and database  | Any new identity needs explicit callback and schema review. Terminal IDs cannot be recycled. Verify grant containment before changing a profile or retiring an app. |
| Medium   | Operations            | Production capacity, latency, shared-egress behavior and multi-replica cutover remain Phase 5 work. Local timings are not production guarantees.                    |

## Directory gateway • local interoperability

The directory suite exercises both hosted profiles using synthetic client metadata. The company portal test uses the actual API issuer, consent, token exchange, refresh and MCP endpoints over a disposable HTTPS proxy. It authorizes two seeded agencies separately, reads each agency's client, checks that a foreign ID and a malformed ID give the same denial, then withdraws one approval and repeats the other read. Run `pnpm --filter @cpsdesk/api exec vitest run test/api/isolation/mcp-gateway-portal.test.ts` after building the shared workspaces.

These checks do not establish hosted interoperability. Capture real Claude and ChatGPT results separately, including client version, revision, date, discovery size, elapsed sign-in response times, refresh behavior, denied cases and each visible tool. Never record live credentials, tool arguments or private replies.
