# Connected apps · page tools

`MCP_PAGE_TOOLS` covers what people can do on the portal's pages that the earlier switches left out. It is one switch for every page and starts off. While it is off no tool or area below exists, including the tools that join an older area.

Each tool calls the service its page calls, with the same permission checks. Reading tools return ten rows a page and text people typed comes back as untrusted. Every change follows the [confirmation rules](mcp-confirmed-changes.md): a summary with record names, a 15-minute expiry, a refusal when the record or the person's access moved on, and emails and notifications only after the change is saved.

A tool joins an older area only where that area's wording already covers it. Everything else has a new area, off until the Director allows it and the person approves it, so an existing approval gains nothing.

## Tools by page

| Page | Area | Tools | Rules |
| --- | --- | --- | --- |
| Dashboard | `team_work:read` | `list_team_work` | Needs the team overview. Posts, leads and reports appear only where the person could open them when they approved, and a change of role closes the area until they reconnect. |
| Clients | `sign_ups:read` | `list_sign_up_requests`, `get_sign_up_request` | For people who may answer sign-ups or see every client. Shows the name, email and company. |
| Clients | `clients:write` | `create_client`, `update_client`, `assign_client_staff`, `remove_client_staff`, `remove_client_person`, `approve_sign_up_request`, `reject_sign_up_request` | Each tool is listed only with the page's own permission. `update_client` changes only the details given and shows the current ones. A new account manager replaces the current one, and the summary names who leaves. The owner of a client can't be removed. A change of role closes the area until they reconnect. |
| Projects | `project_details:write` | `create_project`, `update_project` | `create_project` needs the right to create projects; `update_project` works on projects the person may edit and changes only the details given. |
| Projects | `work_notes:write` | `set_my_phase_note` | Only the person's own note on a phase they are assigned to. |
| Projects | `assigned_inputs:write` | `get_my_phase_inputs`, `fill_my_phase_inputs` | The description and link a colleague gave the person to fill in, while they are open. The summary says which of them already hold something. Their progress and note stay as they are, and files are added in the portal. |
| Content | `content_management:write` | `schedule_post`, `update_published_post`, `ask_post_approval`, `withdraw_post_approval` | Scheduling and editing a published post need the right to publish. Asking the client needs the right to ask, and the summary names who is asked. A live post can't be scheduled again. A post its client was asked about, or can see, stays with that client. Unpublishing stays in the portal. |
| Content | `work_notes:write` | `set_my_post_note` | Only the person's own note on a post they are assigned to. |
| Content | `assigned_inputs:write` | `get_my_post_inputs`, `fill_my_post_inputs` | The same for a post's caption and link. They close while the client reviews the post and once it is scheduled or published. |
| Forms | `form_withdrawal:write` | `withdraw_form` | The author or a reviewer, before the client has answered. The client's saved draft goes with it. |
| Inquiries | `leads:write` | `set_lead_status`, `add_lead_note`, `make_lead_client`, `mark_inquiry_read` | People who manage inquiries work every lead, others only those of the inquiries they own. `make_lead_client` also needs the right to add clients. |
| Inquiries | `inquiries:write` | `duplicate_inquiry` | The copy is closed, so the older area already covers it. |
| Documents | `files:read` | `list_files`, `list_file_folders` | Names, types, sizes and who sees each file. Never its content, a preview or a download link. |
| Documents | `files:write` | `create_file_folder`, `rename_file_folder`, `update_file`, `share_files`, `stop_sharing_file`, `set_file_team_access` | Only the person's own files, except that the Director may stop any file being shared with a client. The email to a client goes out after the change is saved. A change of role closes the area until they reconnect. |
| Documents | `contracts:read` | `list_contracts`, `get_contract`, `read_contract_text`, `list_contract_signers` | The contracts the person sees on the page. The text comes a page at a time, as a long contract doesn't fit in one reply. `list_contract_signers` needs the right to write contracts. A PDF is named, never opened. |
| Documents | `contracts:write` | `create_contract_draft`, `update_contract`, `send_contract`, `take_back_contract` | Needs the right to write contracts. An update changes only what is given, and the summary names the parts it replaces. Sending never signs, even when the sender is the one who signs: they are asked to sign in the portal like the client. |
| Calendar | `meetings:read` | `get_my_availability` | The person's own hours, which the older area's schedule already reflects. |
| Calendar | `availability:write` | `set_my_availability` | Only the person's own hours and days off. Booked meetings stay as they are. |
| Messages | `messages:read` | `search_messages` | Searches only the chats the older area already lists. |
| Messages | `chat_management:write` | `edit_my_message`, `delete_my_message`, `mute_chat`, `get_message_settings`, `set_message_settings` | Only messages the person sent, within the portal's time limit. Muting, and being emailed about unread messages, is for that person alone. A change of role closes the area until they reconnect. |
| Notifications | `notifications:read` | `get_notification_preferences` | The person's own choices per category. |
| Notifications | `notification_settings:write` | `mark_notification_unread`, `set_notification_preferences` | Only the person's own notifications and choices. A browser still has to allow push itself. |
| Activity reports | `report_requests:write` | `request_activity_report`, `update_requested_report`, `withdraw_requested_report`, `save_report_template`, `delete_report_template` | Need the right to request reports. A plan changes only until the report is sent, and a request is taken back only before any work on it. An own draft can't be withdrawn here, since that deletes it. |
| Activity reports | `report_requests:write` | `list_report_templates`, `set_report_reviewers` | Also for people who only write their own reports. |
| Activity reports | `report_requests:write` | `reopen_activity_report` | The Director only. A change of role closes the area until they reconnect. |
| Settings | `staff:read` | `list_staff` | For people who manage staff. Shows no sign-in times, two-step details or unconfirmed email. |
| Settings | `settings:read` | `list_departments` | Part of the company settings the older area already covers. |
| Settings | `staff:write` | `resend_staff_invitation`, `cancel_staff_invitation` | For an invitation that is waiting or has expired. Cancelling removes the account, so it is refused once the person joined or has work here. |
| Settings | `staff:write` | `change_staff_email`, `withdraw_staff_email_change` | Someone who never joined gets their invitation at the new address. Someone who did keeps the old one until they confirm the new one. |
| Settings | `staff:write` | `get_staff_work` | What a person holds and who could take it over, before `set_staff_active` [hands it over](mcp-admin-changes.md#what-to-review). |
| Settings | `company:write` | `update_company_details`, `set_time_zone`, `set_brand_color`, `remove_logo`, `save_department`, `set_department_archived` | For people who manage settings. Details left out stay as they are. Departments are archived, never deleted. |
| Settings | `help_center:read` | `list_help_questions`, `get_help_question` | For people who may write the Help Center, hidden questions included. Answers come one at a time, as ten don't fit in one reply. |
| Settings | `help_center:write` | `add_help_question`, `update_help_question`, `reorder_help_questions`, `remove_help_question` | Clients see a change at once unless the question is hidden. An update changes only what is given. Removing is permanent. |
| Client accounts | `my_content:read` | `get_my_post` | A post the company already sees in `my_content`, with its caption and what was asked. |
| Client accounts | `my_projects:read` | `list_my_project_phases`, `get_my_phase` | Only phases that are live or were sent for approval. |
| Client accounts | `my_approvals:write` | `answer_post_approval`, `answer_phase_approval` | Only the person who was asked, and only for the version they were shown. Asking for changes needs a comment. |
| Client accounts | `my_files:read` | `list_my_files` | Names, types and sizes. Never a file's content or a link. |
| Client accounts | `my_contracts:read` | `list_my_contracts`, `get_my_contract`, `read_my_contract_text` | Contracts sent to the company, never a draft. Reading one here doesn't tell the team it was opened. |
| Client accounts | `my_help_center:read` | `my_help_center`, `get_my_help_answer` | The questions the agency shows, with its support email and WhatsApp number. Never a hidden question. |
| Client accounts | `my_meeting_changes:write` | `update_my_meeting_request`, `withdraw_my_meeting_request`, `cancel_my_meeting` | As on the page: a request changes only until it is answered. |
| Client accounts | `my_forms:write` | `save_my_form_draft` | Saves without sending. The older area already covers sending the answers. |
| Client accounts | `my_company:write` | `update_my_company` | The account's owner only. |

## Left out

- **Dashboard calendar.** Only clients have one, and `my_calendar` already reads it. Staff read their own schedule with `list_meetings` and a project's dates with `get_project`.
- **File contents**, previews, uploads and downloads, including files someone was given to add to a phase or a post.
- **A client's own choice** about emails for unread messages stays in the portal. Staff have `set_message_settings`.
- **Signing a contract**, or answering one as a client. A signature is a person's own act on the text in front of them, so an app can't give it, not even with a confirmation.
- **Renewing or copying a contract, contract templates, uploading PDFs and changing the details of a paper contract** stay in the portal.
- **Permanent deletion** of a client, project, post, file, folder, contract, lead or inquiry stays in the portal.
- **Passwords, two-step sign-in, signed-in devices, account ownership, connected app settings and exports** stay in the portal.
