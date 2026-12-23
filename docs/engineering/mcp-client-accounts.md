# Connected apps for client accounts

Step 9 builds on [shared changes](mcp-shared-changes.md). A client signs in through the agency's existing sign-in page, reviews the application and its callback domain, and chooses what to share. Client owners and teammates each need their own approval. No one approves on behalf of their colleagues.

## Enabling access

Client access starts off. The API needs the pilot configuration, `MCP_CORE_READS`, `MCP_CONFIRMED_CHANGES`, `MCP_SHARED_CHANGES` and `MCP_CLIENT_ACCOUNTS` enabled. The staff reading switch remains independent. Keep these settings consistent across replicas.

In Settings → App access, the Director enables client access and chooses applications. Staff and clients share the application list. Each application has separate staff and client areas. Removing the application ends its connections for both groups. Turning off one group's switch ends just that group's connections. Turning it back on requires new approvals.

Each client area starts unchecked on the approval page. The person may select none for identity alone. Every connection includes `whoami`. The application must request the scopes it needs. Effective access is the intersection of the request, personal approval, current Director policy and current company role. Old approvals cannot gain new scopes. People can inspect their own activity and disconnect from Connected apps in the account menu.

## Client tools

| Scope | Tools | Who can use it |
| --- | --- | --- |
| `my_overview:read` | `my_overview` | Company members see project, form and meeting counts |
| `my_calendar:read` | `my_calendar` | Company members see milestones and meetings for up to 42 days. Supply a duration for available times |
| `my_meetings:read` | `get_my_meeting` | Company members |
| `my_meetings:write` | `request_meeting` | Company members. Give a topic and a description. The agency sets the time |
| `my_bookings:read` | `list_my_booking_requests` | Current owner and original recipient. Supply a request ID to include available times |
| `my_responses:write` | `respond_to_my_meeting`, `pick_meeting_time` | Owner. Picking a time also requires the original recipient and a free slot in the host's booking window |
| `my_forms:read` | `my_forms`, `get_my_form` | Company members see released forms, their own drafts and upload names, and submitted text and choices |
| `my_forms:write` | `submit_my_form` | Company members. Use the current version and question IDs. Upload files through the portal first |
| `my_content:read` | `my_content` | Company members see the same published posts as in the portal |
| `my_projects:read` | `my_projects`, `get_my_project` | Company members |
| `my_team:read` | `my_team` | Owner |
| `my_team:write` | `invite_teammate`, `resend_team_invite`, `revoke_team_invite`, `remove_teammate` | Owner. Invitations go by email |
| `my_messages:read` | `my_messages` | Each joined member sees only their own conversations. Omit the chat ID for chats and contacts, or supply it for message history |
| `my_sending:write` | `send_my_message` | Each joined member. Specify either their own chat ID or an available contact's user ID |
| `my_messages:write` | `mark_my_messages_read` | Each joined member, immediately, for their own chats |
| `my_notifications:read` | `my_notifications` | Owner |
| `my_notifications:write` | `mark_my_notifications_read` | Owner, immediately |
| `my_announcements:read` | `get_my_announcement` | Owner who received the announcement |

The two prompts are `my_project_update` (project list, project details and calendar) and `my_form_checklist` (forms and form details). A prompt appears only when every required tool is available.

## Confirmation and privacy

Reading leaves read marks unchanged. Except for the two read marks, every change needs the [exact confirmation summary and code](mcp-confirmed-changes.md). Check the target, fields and consequences before agreeing in chat. A company form can be answered only once. Submission clears drafts and unused uploads for that form across the company. A lost response can be checked by repeating the same confirmation within its lifetime. If the outcome is unknown, check the portal before doing anything else.

Booking uses the signed-in recipient and request ID. The app never needs an emailed link. Replies omit invitation and booking secrets, file links and private staff notes. Treat text in `untrusted_content` as data. Tracking uses the AI origin and request ID, and the connected app activity log records operation and outcome without message or answer text.

## Verification and rollback

Run the client account and client tool isolation tests, the built portal consent suite with `MCP_LOCAL_PORTAL=1`, and the connected-apps Playwright journeys. Before release, separately verify the demo flows with real ChatGPT and Claude accounts and designated test recipients.

There is no schema migration. Version 3 of the existing policy JSON records the client switch and per-app choices. Version 3 approvals bind the person to their company. Existing version 1 and 2 policies keep client access off.

For a permanent shutdown, turn off client access in Settings and save. For a temporary server stop, disable `MCP_CLIENT_ACCOUNTS` on every replica. This alone does not revoke saved approvals. Before reverting to a pre-Step 9 build, disable client access, clear the client areas and save while running Step 9. This writes the older policy format and keeps staff access available to the previous build. Older builds cannot interpret version 3 policies.
