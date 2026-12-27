# Directory review checklist

This is a plan for an approved demo trial. No live result or permission to publish is implied. Use [CpsDesk Connect](mcp-gateway.md) at `https://mcp.cpsdesk.com/mcp` for both hosted clients. A company with the gateway on accepts no direct connections.

## Prepare the demo

1. Review [enrollment and rollback](mcp-gateway-operations.md), [credential handling](mcp-gateway-security.md) and the [company release guide](mcp-release.md). Use disposable sample data, test-only destinations and a dedicated reviewer account. Share the login privately with each reviewer. Never put credentials in this repository.
2. With approval, deploy the gateway and configure HTTPS, health alerts and the OpenAI challenge. Apply portal migration 0077. On the demo portal, verify `MCP_PILOT`, the pilot agency list and `MCP_OAUTH_CIMD` before enabling `MCP_GATEWAY`. Enroll the exact company hostname.
3. Verify identity first. For the proposed listing, enable `MCP_CORE_READS` and then `MCP_CONFIRMED_CHANGES` with separate approvals. A Director enables **ChatGPT** and **Claude** in Connected apps and chooses areas for each platform. Both start off, even where direct connections were approved before. Reconnect and approve only the areas to be tested.
4. Provide a sample client called North Studio, a project assigned to the reviewer, and an unread test notification. Start with an empty private note on the sample client. Use a second isolated test company for the cross-company check. Reset the fixtures between runs.

## What the reviewer should see

The demo portal's switches decide what is offered. The gateway itself can pass on every area. With only the two switches above, a fully approved Director can see **36 tools**. These include `whoami`, [16 core reads](mcp-core-reads.md), [18 personal changes](mcp-confirmed-changes.md) and `confirm_change`. Three actions that mark notifications or chats as read take effect immediately. The other 15 prepare a summary. Apply them only after explicit agreement to that exact summary. Broader staff reads, shared changes, administration, image links, team forms, client accounts and public inquiries are outside this listing.

The [portal integration test](../../apps/api/test/api/isolation/mcp-gateway-portal.test.ts) checks titles, all three hints, both directory profiles, a narrower client-only read grant, and two isolated agencies through the gateway. Its vendor metadata is simulated. Run the following cases in **each** hosted product and exercise every advertised tool, including cancel and removal paths. Supply sample record references out of band when a related read tool is outside the listing.

| Case | Action in the demo | Expected result |
| --- | --- | --- |
| 1 | Connect, enter the supplied hostname, sign in at that portal and ask “Who am I in CpsDesk?” | The reviewer and correct company appear. |
| 2 | Ask “Find North Studio and show its overview.” | Search finds the sample client. The overview omits redundant IDs and timestamps. |
| 3 | Ask “Which project phases are assigned to me?” | The answer matches the reviewer's assignments in the portal. |
| 4 | Ask to save “Review complete” as a private note on North Studio. Check the portal before agreeing, then confirm. | The note stays empty until the reviewer approves the summary and is then saved once. |
| 5 | Ask to list notifications and mark the selected sample notification as read. | Only the chosen notification changes and the new state appears in the portal. |
| 6 | Enter an unenrolled company during connection. | A neutral error allows retry without redirecting to the submitted address. |
| 7 | Request the other demo company's client by ID. Repeat with a malformed ID. | Both return the same unavailable result and no client data. |
| 8 | Disconnect the app in the portal, then repeat a read and try to refresh. | Neither succeeds. A fresh sign-in and approval are required. |

## Submission materials and evidence

- Record the client version, build, date, scopes, per-tool result and response timing in the [compatibility record](mcp-client-compatibility.md). Keep tokens, codes, cookies, full URLs with queries, user records and screenshots of secrets out of evidence.
- Verify hosted OAuth discovery, exact callback, S256, issuer on success and denial, token rotation and rejection of expired or revoked grants. Measure Claude responses end to end against ten seconds for sign-in replies and thirty seconds for refresh. Exclude the time the reviewer spends entering details.
- Check the imported tool descriptions, schemas, titles and safety hints. Disclose the fields needed for follow-up actions and the gateway's encrypted credential retention. Check untrusted content cannot cause unapproved actions.
- Obtain approved publisher details, descriptions, categories, icons, website, support contact, privacy policy and terms. Document data types, uses, recipients, retention, disconnection and deletion. Confirm the current directory requirements before submission.
- For Claude, choose a permanent slug and verify hosted access over HTTPS. Loopback clients are outside this profile. For ChatGPT, verify the business and domain, confirm distribution countries and prepare a recorded walkthrough, starter prompts, test outcomes and release notes.

Demo deployment, directory submission, publication and each production rollout are separate decisions. Disable the demo enrollment if isolation, approval or revocation fails.
