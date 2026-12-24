# Grant connected apps access by area, and confirm changes in chat

**Status** Accepted by the owner on 17 December 2026. [Core reads](../mcp-core-reads.md) are available behind a switch that defaults off. [Staff reads](../mcp-staff-reads.md) have a separate switch that also defaults off. [Confirmed changes](../mcp-confirmed-changes.md) require a separate switch that defaults off and separate write approvals. [Shared changes](../mcp-shared-changes.md) add eleven independent choices behind a further switch that defaults off. [Administrative changes](../mcp-admin-changes.md) add three separate choices for staff, permissions and phase deletion. [Team forms](../mcp-team-forms.md) add three more. [Deleting forms](../mcp-form-deletion.md) adds one. All start off.

## Context

The old portal gave connected apps about 130 tools, covering reading and changing most modules. The owner wants the new portal to match it. The pilot allows one tool, `whoami`, and its earlier plan required a separate approval screen in CpsDesk for shared changes and ruled out deletions, staff and permission changes entirely.

One approval per tool would make the consent page unreadable at that size. One approval for everything would leave people unable to share projects without also sharing clients.

## Decision

**Access is granted by area.** An area is a scope such as `clients:read`. Four limits apply on every call, and the narrowest wins:

1. The release offers the area. [AccessCatalog](../../../apps/api/src/modules/oauth/access-catalog.ts) lists the released ones.
2. The Director allows it for that app.
3. The person left it ticked when they approved the app.
4. The person holds the permission for it now.

[The staff policy](../../../apps/api/src/modules/connected-apps/access/staff-policy.ts) maps each area to its permissions. Approval also records which widening permissions the person held, such as `clients.view_all`. Losing one narrows the connection on the next call. Gaining one later does not widen it until they approve the app again.

**Turning an area off is not a disconnect.** The connection stays and loses the area on its next call. Turning the area on again restores it for people who had approved it. Turning an app off, or staff access off, still ends its connections for good.

**A tool and its area ship together.** Each module declares its tools with their area. [ToolRegistry](../../../apps/api/src/modules/mcp/registry/tool-registry.ts) stops the API from starting when a tool's area isn't released, when a released area has no tools, or when two tools share a name.

**Changes are confirmed in chat.** Only marking your own notifications or conversations as read takes effect immediately. Every other change tool first returns a summary of exactly what will happen. The change runs only after the person agrees in the conversation and the app sends back the confirmation reference. This replaces the approval screen in CpsDesk and the list of excluded operations. Staff, roles, permissions and deleting a phase may be offered this way. So may deleting forms, which this decision first kept in the portal and which moved here in December 2026 behind a switch of its own. Deleting clients, projects or posts, handing over the Director role and the connected app controls themselves stay in the portal.

## Consequences

- The app relays the person's agreement, so CpsDesk can't prove who agreed. A misled assistant could confirm a change nobody asked for. Permissions, separate areas for changes, short-lived single-use references, the audit trail and the Director's switches limit the damage. They don't remove the risk.
- Areas that hold sensitive fields need their own wording and must start off. Announcement text has its own unticked choice.
- A connection approved for `whoami` alone never gains an area. People approve the app again to add one.
- Consents and policies without areas keep the first stored format. Older releases can't read the second format and treat those rows as closed, so a rollback denies access instead of widening it.
- Every call records its request ID in the activity ledger, next to the name of a registered tool. Unregistered names are stored as `unknown`.
- Neither ChatGPT nor Claude publishes a limit on the number of tools that we could confirm. Users have [reported](https://community.openai.com/t/mcp-server-tools-now-in-chatgpt-developer-mode/1357233) [problems](https://github.com/anthropics/claude-ai-mcp/issues/476) with large lists. Measure the list in both products before each release.

## Verification

- [Area access across two replicas](../../../apps/api/test/api/isolation/mcp-access.test.ts) runs with two areas released only inside the test. It covers partial approval, refresh, forged choices, Director and permission changes, old approvals and another agency.
- Unit tests cover the [policy](../../../apps/api/test/unit/mcp/staff-policy.test.ts), [stored consent](../../../apps/api/test/unit/mcp/stored-consent.test.ts), [stored policy](../../../apps/api/test/unit/mcp/stored-policy.test.ts), [scopes](../../../apps/api/test/unit/mcp/access-catalog.test.ts) and [registry](../../../apps/api/test/unit/mcp/tool-registry.test.ts).

## Revisit when

- A connected app makes a change the person did not agree to.
- ChatGPT or Claude offers a confirmation the server can verify.
- The tool list becomes too large for either product.
