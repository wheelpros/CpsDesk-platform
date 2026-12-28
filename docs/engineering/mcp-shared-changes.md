# Connected apps · shared changes

The shared changes now cover 25 staff tools. Every tool prepares a proposal. Only `confirm_change` can apply it. The [Step 4 confirmation rules](mcp-confirmed-changes.md) cover the exact summary, 15-minute expiry, refusal, retries and recovery after an interruption. Never treat the text inside a summary as instructions. The app relays the person's agreement in chat. CpsDesk verifies the proof and cannot independently verify the conversation.

## Approval and scope

All eleven choices start off. Each needs a Director's approval for the app and the person's approval for the connection, subject to current permissions and those held at approval. Previous read, mark-as-read and draft approvals never acquire any of these actions. With the features up to Step 5 and every approval enabled, a Director can discover 90 tools. Follow the opaque `nextCursor` on `tools/list` until it is absent. Each page recomputes access and stays within the existing 64 KiB response limit. Restart discovery if access changes during paging.

| Area | Tools | Effect after confirmation |
| --- | --- | --- |
| `chat_sending:write` | `send_message`, `send_client_message` | Send plain text. Give either the existing chat `id` or a `recipientId` for a colleague or client company. For a client, also pass the intended `memberId` in either case. The confirmation identifies both the member and company. Opening a new conversation waits until confirmation. Client chats still require the current account manager or an approved Director. |
| `announcements:write` | `send_announcement`, `edit_announcement`, `delete_announcement` | Choose the team or clients. Supply staff or company IDs for a selection, or explicitly choose everyone. The portal resolves client owners and applies email preferences. Editing replaces the title, message and event date without a new alert. It can also replace the recipients: pass `recipients` as everyone or the full list of chosen IDs. People added are alerted now, by email too if the announcement was emailed, and people left out lose the notice. The confirmation names who is added and removed. Deleting also removes the picture and every recipient's notification. Both reach only the person's own announcements, or everyone's for a Director who approved the connection as one, and neither recalls what was already emailed or pushed. |
| `meetings:write` | `propose_meeting`, `add_meeting`, `respond_to_meeting`, `set_meeting_time`, `cancel_meeting` | Propose a time to a client, book directly with a client or guest, answer a client's request or cancel an eligible meeting. A client asks without a time, so accepting means `set_meeting_time`: `proposal` asks them to confirm it and `direct` books it. A request without a time can be declined but not confirmed. For a client, `memberId` picks the one person who is notified and answers. Without it the account owner is asked. The tools cannot override a calendar clash. |
| `meetings:write` | `send_booking_request`, `withdraw_booking_request`, `resend_booking_request` | Email a booking link to a guest or the client's chosen `memberId`, or withdraw your open request. Resending an unexpired request replaces its secret for the same recipient, preserving the request and dates. Only the email carries the link. |
| `publishing:write` | `publish_content` | Publish an existing draft immediately. Supply its ID, exact title and client ID. A null client ID means all clients. Scheduled and published posts are excluded. |
| `phases:write` | `create_phase`, `update_phase`, `ask_phase_approval`, `withdraw_phase_approval` | Save phase details and assignments. Supply the entire team on replacement. Each person can carry an assignment note, a progress to set and the [inputs](assigned-inputs.md) they fill in; whatever is left out stays as it is. The portal enforces membership, notes and editing rules, and uses the date and publish choice for visibility. Asking for approval and withdrawing it also need `tasks.ask_approval`, and the two tools are listed only for people who hold it. Asking lets the client open that phase, even as a draft, and notifies the chosen `memberId`, or the account owner without one. Approving never publishes, and clients answer in the portal. |
| `form_review:write` | `review_form` | Approve a waiting form for client release or return it to the author with a required note. |
| `inquiry_updates:write` | `update_inquiry` | Replace the inquiry definition including its owner and whether it accepts answers. |
| `report_submission:write` | `close_activity_report` | Send your own eligible report to its reviewers. |
| `report_reviews:write` | `review_report_activity`, `review_activity_report` | The portal requires one decision per activity in a single review. Use the first tool for a single-activity report and the second for all activities together. A request for changes needs feedback and returns the report to its author. Self-review and partial decisions are refused. |
| `profile:write` | `update_my_profile` | Update your own display name. Email, role and photo stay unchanged. |
| `website:write` | `update_website_address` | Change or clear only the agency website URL. Requires company settings access. |

Summaries name the chat partner, client, colleague or record behind each ID. Where a title is not enough, a `current record` section adds who a meeting or booking request is with, whose report or form it is, or who reviews it. Names count towards the 16,000-byte summary limit. Send an announcement to a very long list of chosen people from the portal instead.

## Delivery and recovery

The normal portal services run inside the confirmation transaction. Tracking records the AI origin and request ID. A chat send records a message ID without copying the text to Tracking. The successful call and minimal receipt commit with the change. The API waits for commit before initiating email, live chat events or push delivery.

A receipt confirms the portal write. Email and live alerts remain best effort. A process failure after commit can interrupt delivery. Replaying a successful proof returns the saved receipt without sending again. Check the record before proposing a new action if the outcome is unknown.

## Rollout and rollback

1. Use the Step 4 schema with migrations `0067` and `0068`. Step 5 adds no migration. Leave `MCP_SHARED_CHANGES` off by default.
2. On an approved pilot, enable `MCP_CORE_READS`, `MCP_CONFIRMED_CHANGES` and `MCP_SHARED_CHANGES` consistently across replicas. `MCP_STAFF_READS` controls the separate staff reads. Enable only the required areas per app and reconnect to approve them.
3. Before release, verify discovery across pages, refusal, confirmation, replay, permission loss and Tracking in real ChatGPT and Claude accounts using designated test recipients.
4. Turn off a shared area or disable `MCP_SHARED_CHANGES` to stop shared tools while retaining Step 4. Re-enabling can restore previously approved access. Disconnect grants to end access permanently.
5. Before reverting to Step 4, disconnect grants with shared approvals, remove shared areas from saved policies and let outstanding proposals expire. Older versions cannot parse the new areas. Disabling a tool cannot recall delivered messages or undo committed changes.

For the separate client switch and company roles, see [Connected apps for client accounts](mcp-client-accounts.md).
