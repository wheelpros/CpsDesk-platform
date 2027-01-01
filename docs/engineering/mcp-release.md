# Connected apps release guide

Every area ships switched off. On the demo, `MCP_CORE_READS` and `MCP_CONFIRMED_CHANGES` were on when it was last checked, on 1 January 2027. Check the current per-company configuration before a rollout. A portal accepts connections through the shared gateway or directly, never both. This guide covers what each switch offers, the order to turn them on, how to test with Claude and ChatGPT, and how to withdraw them.

Each agency runs its own server, so each one is updated and switched on separately. Every deployment, database update and switch needs the owner's approval.

## Release notes

| Switch | Adds | Migrations | Guide |
| --- | --- | --- | --- |
| `MCP_GATEWAY` | Connections through the shared gateway for ChatGPT and Claude, in place of direct ones | 0077 | [gateway](mcp-gateway.md) |
| `MCP_PILOT` | Sign-in, approval, `whoami` and Connected apps | Up to 0066 | [registration](mcp-registration.md) |
| `MCP_CORE_READS` | 17 reading tools: dashboard, clients, projects, meetings, notifications, announcements | None | [core reads](mcp-core-reads.md) |
| `MCP_STAFF_READS` | 28 reading tools, 7 prompts and 3 attachable records | None | [staff reads](mcp-staff-reads.md) |
| `MCP_CONFIRMED_CHANGES` | `confirm_change` and 18 changes to a person's own work | 0067, 0068 | [confirmed changes](mcp-confirmed-changes.md) |
| `MCP_SHARED_CHANGES` | 25 changes others see: messages, announcements, meetings, publishing, phases, reviews | None | [shared changes](mcp-shared-changes.md) |
| `MCP_IMAGE_LINKS` | 6 image tools and an image link on content drafts | None | [image links](mcp-image-links.md) |
| `MCP_ADMIN_CHANGES` | 7 tools for staff, permissions and deleting a phase | None | [admin changes](mcp-admin-changes.md) |
| `MCP_TEAM_FORMS` | 5 team form tools and 2 prompts | 0069 to 0071 | [team forms](mcp-team-forms.md) |
| `MCP_FORM_DELETION` | 2 tools for deleting client and team forms | None | [deleting forms](mcp-form-deletion.md) |
| `MCP_PAGE_TOOLS` | The rest of what the portal's pages can do: 98 tools | None | [page tools](mcp-page-tools.md) |
| `MCP_CLIENT_ACCOUNTS` | 13 reading tools, 11 changes and 2 prompts for clients | None | [client accounts](mcp-client-accounts.md) |
| `MCP_PUBLIC_INQUIRIES` | A public endpoint for answering an inquiry form, with 1 prompt | 0072 | [public inquiries](mcp-public-inquiries.md) |

The team forms page itself is part of the portal and is always on. With every staff switch on, a fully approved Director discovers 192 tools across pages of `tools/list`.

## Switches and what they build on

A switch set without the switches it builds on offers nothing. The API logs `mcp_switch_ineffective` at start-up with the missing names. [`mcp-switches.ts`](../../apps/api/src/modules/oauth/mcp-switches.ts) is the single source.

| Switch | Also needs |
| --- | --- |
| `MCP_GATEWAY` | `MCP_PILOT` and `MCP_OAUTH_CIMD` |
| `MCP_CORE_READS` | `MCP_PILOT` |
| `MCP_STAFF_READS` | Core reads |
| `MCP_CONFIRMED_CHANGES` | Core reads |
| `MCP_SHARED_CHANGES` | Core reads, confirmed changes |
| `MCP_IMAGE_LINKS` | Core reads, confirmed changes |
| `MCP_ADMIN_CHANGES` | Core reads, confirmed and shared changes |
| `MCP_TEAM_FORMS` | Core reads, staff reads, confirmed and shared changes |
| `MCP_FORM_DELETION` | Core reads, staff reads, confirmed and shared changes |
| `MCP_PAGE_TOOLS` | Core reads, staff reads, confirmed and shared changes |
| `MCP_CLIENT_ACCOUNTS` | Core reads, confirmed and shared changes |
| `MCP_PUBLIC_INQUIRIES` | `MCP_PILOT` |

Set the same values on every API replica. A switch only makes an area available. The Director still allows it per app in Settings → App access, and each person approves it on the approval page. Sensitive areas start unticked.

## Release order

1. Back up the database and note the current API and web images.
2. [Release](../../README.md#releasing) with every new switch off. Migrations 0067 to 0072 only add tables, columns and checks. Later ones don't: 0073 and 0074 give each client member [their own chats](decisions/0007-private-client-chats.md), and 0075 moves [client contact numbers](../../README.md#database-changes) to the company. Going back past those needs the matching database backup.
3. Check that `whoami` still works for an existing connection and that no new area is offered.
4. On the demo, turn switches on one at a time in the order of the first table. After each, allow its areas for one app, reconnect, and run the tests below with Claude and ChatGPT.
5. Offer the tested switches to one agency, listed in `MCP_AGENCIES`, then to others one at a time. Public forms and client access go last.

## Tests with Claude and ChatGPT

On claude.ai, add a custom connector with `https://mcp.cpsdesk.com/mcp`. On ChatGPT, add it as a connector in developer mode. Where the gateway is off, use `https://<agency>.<base-domain>/api/mcp`. Sign in as the Director, approve, then for each switch:

- **Reading:** ask for a list and one record. Check another agency's ID and a malformed ID get the same refusal.
- **Changes:** ask for a change. The app must show the whole summary and ask before calling `confirm_change`. Confirm once, then repeat the confirmation and check nothing happens twice.
- **Limits:** untick the area in Settings and check the next call is refused without reconnecting.
- **History:** check each call appears under AI activity in Connected apps and in Tracking.

Use demo accounts and designated test recipients, since messages, invitations and notifications are real.

## Withdrawing

- **One area for one app:** untick it in Settings → App access. The next call is refused.
- **A whole switch:** set it to `false` on every replica. Pending proposals for it can't be confirmed. Completed changes stay.
- **Every connection:** disconnect the app in Settings, which ends its grants. Data already shared can't be recalled.
- **Older images:** before rolling back to an image that predates an area, untick its areas, turn off client access and disconnect affected grants. Keep the schema when going back no further than migration 0072. Before 0073 to 0076, restore the matching backup.

## Known limits

- Confirmation relies on the app asking the person. CpsDesk proves what was confirmed, not that a person said yes.
- Text people typed comes back labelled as untrusted, which lowers the risk of hidden instructions but can't remove it.
- A team form with a required file, and any file upload, must be completed in the portal.
- The gateway passes on only the areas its own build knows. Release it before switching on an area added since, or people are never offered it.
- Real-client tests so far cover `whoami` only: ChatGPT on 15 December 2026 and Claude on 19 December 2026.

## Company opt-in for the shared gateway

Apply migration 0077 first. Keep `MCP_GATEWAY=false` unless the operator has approved gateway access. The gateway requires `MCP_PILOT`, an enrolled agency in `MCP_AGENCIES`, `MCP_OAUTH_CIMD` and `MCP_GATEWAY` on each API replica. Set the same value on all of them.

**Turning `MCP_GATEWAY` on ends direct connections.** The portal refuses direct clients at sign-in, code exchange, token refresh and every call, and leaves their connections out of the lists and counts. People reconnect once by adding `https://mcp.cpsdesk.com/mcp` to Claude or ChatGPT. Tell them before the change.

In **Settings → App access → Allowed apps**, a Director sees one switch for **ChatGPT** and one for **Claude**. Both start off, even where direct connections were approved before, and nobody can connect until the Director turns one on, chooses its areas and saves. That save stores gateway approvals only and permanently ends the leftover direct connections. Each connection still needs personal consent. The release switches, the person’s permissions and what the app requests can further restrict access.

Turning a platform off and saving ends its connections. To end the current connections while allowing fresh approvals, filter by platform and use **Disconnect** in the connection actions, or disconnect a single row.

To withdraw the gateway, turn off `MCP_GATEWAY` and restart every API replica. This blocks discovery of the gateway clients and use of their tokens, and the portal accepts direct clients again:

- If the Director saved while the gateway was on, the direct approvals are gone. Both platforms show as off until the Director turns them on.
- If nothing was saved, the earlier direct approvals and unexpired connections work again.
- Gateway approvals stay dormant. Turning the switch back on may restore unexpired connections. For permanent withdrawal, disable the [enrollment](mcp-gateway-operations.md) and turn each platform off before the switch.

Verify a direct login, a blocked gateway call and a denied token refresh.
