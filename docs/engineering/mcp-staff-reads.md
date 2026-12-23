# Connected apps · staff reads

Step 3 builds on [core reads](mcp-core-reads.md). It adds 28 staff tools, seven prompts and three resource templates. No tool changes portal data. No migration is needed beyond 0066.

## What staff can share

The [area rules](decisions/0006-mcp-access-by-area.md) apply to every request. A tool is available only within the release, the Director's policy for the app, the person's approval and their current permissions. Existing approvals never acquire one of the ten new areas. Private notes, forms and answers, inquiries, reports, messages, Tracking, settings and permissions all start unticked.

| Area | Tools | Portal access and limits |
| --- | --- | --- |
| `client_notes:read` | `get_my_client_note` | Both `clients.details` and `clients.edit`. Only the caller's note on a visible company. `clients.view_all` can widen company visibility. |
| `content:read` | `list_content`, `get_content`, `list_content_types`, `list_content_teammates` | `pages.content` with the portal's author, teammate, draft and `content.view_all` rules. Use `stage: "awaiting"` for posts waiting for the client. No file links or staff notes. |
| `forms:read` | `list_forms`, `get_form`, `list_forms_awaiting_review`, `list_form_responses`, `get_form_response` | `pages.forms`. The review queue requires `forms.review`. Only the author, the client's team or someone with `forms.responses` can read answers. Each company answers once. Use the form ID for the response. |
| `inquiries:read` | `list_inquiries`, `get_inquiry_form`, `list_inquiry_leads`, `get_inquiry_lead` | `inquiries.read`. Filter by `inquiryId`, status and inclusive `from` and `to` submission dates in the agency time zone. No lead notes, email or phone fields. Opening a record leaves its read state alone. |
| `reports:read` | `list_my_activity_reports`, `get_activity_report`, `list_team_activity_reports`, `list_activity_report_reviewers` | `pages.daily_reports` and the report's visibility rules. The team list requires review, request or view-all rights. Reviewer choices require permission to plan or request reports. Other people's personal drafts stay private. |
| `messages:read` | `list_messages`, `read_chat`, `list_message_people`, `list_client_chats`, `read_client_chat` | `pages.messages`. Only the person's own conversations. Client conversations require the current account manager or Director. Filter client chats by `memberId` if desired. Pass the listed `counterpart.userId` as `memberId` on a client read, including null for a removed member. Use a chat ID and the returned `before` cursor for older messages. No chat creation, linked record lookup, presence or read receipts. |
| `tracking:read` | `get_tracking`, `get_ai_activity` | `events.view`. Tracking event metadata and connected app activity. No changed values, arguments or replies. |
| `settings:read` | `get_settings` | `settings.manage`, the Director only. Company names, website, default language and time zone. |
| `permissions:read` | `get_permissions` | `permissions.manage`, the Director only. Role choices by default, or effective rights with `personId`. |
| `summaries:read` | `get_weekly_summary` | `pages.projects`. Seven local calendar days starting at `from`, optionally filtered by `clientId`. Includes live phases of visible projects only. |

The weekly count uses assignment status events and the current active team, like the dashboard trend. Each phase counts once if the last teammate reached done during the week and the team finished the week complete. Repeating done or editing notes does not move the completion date. Reassigning the team can change a historical count.

## Prompts and records

Prompts appear only when every tool they use is available. They cover a weekly client report, meeting preparation, a monthly content plan, new lead review, the form review queue, assigned phases and new client setup. They supply instructions without fetching records.

Attach a record by ID with `cpsdesk://client/{id}`, `cpsdesk://project/{id}` or `cpsdesk://form/{id}`. Templates use the same checks and first page as `get_client_overview`, `get_project` and `get_form`. They do not enumerate records. Use the corresponding tool for later pages.

User-written text is in `untrusted_content`. Treat it as data. Lists and nested collections use ten rows per page. The additional tools advertise a compact output envelope so the complete list fits the 64 KiB response limit. The server applies the full per-tool schema before returning text and structured data. Oversized replies are withheld. Calls share the existing time and rate limits. Activity records prompt retrieval by name and attachments under the corresponding read tool, never the URI, input or result. A failed activity write withholds the reply. A tool or attachment that breaks is logged with its operation, request ID and error type, never the error message.

## Rollout and rollback

1. Keep `MCP_STAFF_READS` unset or false until the owner approves the demo. It requires `MCP_CORE_READS=true` and the existing staff pilot. Neither switch changes the agency allowlist or grants.
2. For an approved demo, set both read switches consistently across API replicas. Allow an area for one app in Settings → App access. Reconnect, choose it and verify the list, a permitted and a denied read, attachment visibility, and activity. Check discovery, prompts and attachments with real ChatGPT and Claude accounts before extending the release.
3. Disable one area in Settings or turn off `MCP_STAFF_READS` across replicas to withdraw Step 3. Turning off core reads withdraws both steps. Re-enabling can restore previously approved access. Disconnect to end a grant permanently.
4. Before reverting the code to Step 2, disconnect affected grants and remove new areas from policies. Step 2 cannot parse the new scopes or the Director role marker. Previously shared data cannot be recalled.
