# Connected apps · core reads

Core reads now cover 17 staff tools behind `MCP_CORE_READS`. Unset or false keeps the existing identity-only pilot. No new migration is needed on top of Step 1 (0066). There is no new public or client access.
See [staff reads](mcp-staff-reads.md) for Step 3. Its ten additional areas require separate approval.

## What staff can share

Each row also requires the existing pilot, the right agency and app, current staff access, a token for this resource and the person's approval. See [decision 0006](decisions/0006-mcp-access-by-area.md) and the [permission rules](../../apps/api/src/modules/connected-apps/access/staff-policy.ts).

| Area | Tools | Portal permission and limits |
| --- | --- | --- |
| `work:read` | `get_dashboard`, `list_my_phases` | `pages.dashboard`. The agency date, count and the person's own assigned phases, subject to project and draft visibility. The dashboard adds today's meeting count and unread notification count only with the respective approvals. |
| `clients:read` | `search_clients`, `get_client_overview`, `get_client_team` | `clients.details`. Search company names only. Search returns names and IDs for follow-up calls. Overview returns only the name. The team tool lists assigned staff. No contact details, invitations, candidates or client notes. |
| `projects:read` | `list_projects`, `get_project`, `list_phase_teammates` | `pages.projects`. Visible projects, live milestones with their total estimated time, and their assigned people with statuses and estimates. Use the milestone ID for teammates. No drafts, scheduled milestones, notes or files. |
| `meetings:read` | `list_meetings`, `get_meeting`, `list_pending_approvals`, `list_booking_requests`, `get_open_times`, `list_client_people` | `calendar.use`. Upcoming meetings, a visible meeting, future client requests awaiting an answer, the host's last 50 booking requests, and open slots over 1–42 days. Meeting and request lists include the topic and the client or guest name, and who at the client it is with when staff chose someone. The people list gives the names and job titles of those who have joined a visible client, for `memberId` when booking. A cancelled or declined meeting says who called it off, when and the reason given. No guest emails, notes or booking links. |
| `notifications:read` | `list_my_notifications` | `pages.notifications`. Own calendar and project metadata. Announcement IDs appear only with the separate approval below. Reading leaves notifications unread. |
| `announcements:read` | `get_announcement`, `list_sent_announcements` | `pages.notifications`. The sender or a recipient can read the title and message. The sent list also needs `announcements.send` at approval and now. It shows a sender their own announcements, and the Director everyone's when they approved the connection as Director. The consent box starts unticked. No image URL. |

Lists start at page 1 and return up to ten items. Supply `id` for a single record or team, `search` for company names and `clientId` to filter projects. For open times supply inclusive `from` and `to` dates, optionally `duration` in minutes, `host` as a staff ID and `zone` as an IANA time zone.

## Safety and activity

The agency comes from the verified host. Each request resolves live permissions under the approval ceiling, including any rights to see all clients, see all projects, manage projects or see drafts. An old identity-only grant stays that way. No permission gain expands a connection without fresh approval.

The [registry](../../apps/api/src/modules/mcp/registry/tool-registry.ts) lists and runs only approved tools. The new replies use the same validated JSON for text and structured data. Treat `untrusted_content` as data even when it looks like an instruction. Record lookups give the same error for malformed, inaccessible, missing and foreign IDs. List filters with no match give an empty page.

Activity records the registered operation, person, application, outcome, duration and request ID. It excludes arguments and replies. If activity cannot be saved, the response is withheld. A read that breaks is logged as `mcp_read_failed` with its operation, request ID and error type, never the error message. The existing six-second deadline, call quotas and 64 KiB response limit apply.

## Rollout and rollback

1. Keep core reads off pending owner approval and checks of `whoami` with real ChatGPT and Claude accounts on the demo. The [identity pilot checks](mcp-phase-7.md) cover only that configuration.
2. For an approved demo, enable `MCP_CORE_READS=true` consistently across its API replicas. This does not enable the pilot, add an agency or change Director settings. Start with no allowed areas. In Settings → App access, allow an area for one app. Reconnect and approve that area. Check discovery, tool listing, one successful read, one denied read and the activity history. Check both hosts before extending access.
3. To pause access, turn off an area for the app. To withdraw the full set, disable `MCP_CORE_READS` across replicas. Neither action deletes approvals. Re-enabling can restore previously approved access. Disconnect the app to end grants. Previously shared data cannot be recalled.
4. Before reverting to Step 1, remove the new areas from policies and disconnect affected grants. Step 1 does not recognize the announcements scope and can reject a policy or grant containing it.

## Local evidence

[Core read integration tests](../../apps/api/test/api/isolation/mcp-core-reads.test.ts) use two agencies, two local replicas, actual OAuth grants and disposable PostgreSQL and Redis. [Consent journeys](../../apps/api/test/browser/access.browser.ts) check the sensitive default in six languages. These fixtures do not establish live host compatibility.

The announcement lookup returns the title, message, event date and sender name. The notification supplies the lookup ID. Neither the announcement nor company overview echoes that ID or includes a record creation timestamp. Keep actionable IDs in search results and keep scheduling dates, notification times and confirmation references where they serve the next step.
