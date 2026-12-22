# Private conversations for each client member

## Context

A company can have several people working with the same account manager and Director. A shared company inbox would expose earlier messages to everyone who joins. Each conversation instead belongs to two people. This decision changes the Messages rule described in [menu permissions](0005-menu-permissions.md).

## Access and delivery

The [Messages module](../../../apps/api/src/modules/messages/access/chat-rules.ts) checks the agency, company, client user and staff user. Clients must be active and have joined. A change of company owner changes the label shown to staff. It never transfers a conversation. Search, unread counts, profile previews and approved connected apps use the same participant rules.

The current account manager and Director each have their own conversations. A replacement manager starts fresh and cannot read the former manager’s messages. A client may still read their own history with the former manager. Removing a client member detaches the conversation permanently. The participating staff member can still read it while entitled to answer that company. A new account using the same email cannot inherit it.

Live updates go to the participants. Access to the shared transport grants no access to other people's notifications or the company settings. Browser push and email give the sender’s name and a link to the signed-in portal. Message content stays out of those alerts.

## Release and rollback

Apply migrations 0073 and 0074 together with the matching API, web and connected-app contracts. Migration 0073 assigns previous conversations to the current owner before creating the per-member unique index. This relies on the pre-production data assumption. Migration 0074 preserves history by clearing only the removed user reference.

Keep the [connected-app switches](../mcp-release.md) off. If a messaging area is enabled later, each member must approve their own access. Staff tools require a member for client reads and sends. See [staff reads](../mcp-staff-reads.md) and [confirmed sends](../mcp-shared-changes.md).

Once members have separate histories, the older company-level lookup could return another person’s messages. Fix forward. If a rollback is unavoidable before accepting new writes, restore the matching pre-release database and application together. Never merge member histories to recreate the old unique key.

## Verification

The [database upgrade](../../../packages/db/test/messages-upgrade.test.ts) checks existing history. The [privacy tests](../../../apps/api/test/api/messages/private-chats.test.ts) exercise four independent chats and denial in both directions. The [browser journeys](../../../apps/web/e2e/messages/private-chats.spec.ts) cover English and Arabic on both layouts.
