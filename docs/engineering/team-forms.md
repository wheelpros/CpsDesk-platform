# Team forms

Staff open **Forms → Team forms**. Recipients can also follow a notification directly to `/forms?team=true&open=<id>`. Clients keep their existing Forms page.

## Sending and answering

Staff with `team_forms.send` choose the whole team, roles, people or a combination of roles and people. The API resolves active staff in the current agency when it sends the form. Pending invitations and deactivated accounts are excluded. A colleague selected twice receives one invitation. The sender is excluded. Sending the same draft again, after a double press or a lost reply, returns the first form and notifies nobody twice. Later role changes leave the recipient list intact.

The builder shares the client question editor, the 100-question limit and the existing question types. Each file can be up to 5 MB. Optional due dates use the agency calendar. They are reminders. The sender or Director decides when to close and reopen the form.

Each recipient can submit once while the form is open. Closing and reopening preserves submissions. The Forms badge counts open invitations awaiting the signed-in person's answer. A recipient can revisit past answers even without access to client forms.

## Access to responses

| Person | What they can see | What they can do |
| --- | --- | --- |
| Recipient | Their own submission and files | Answer once |
| Sender or Director | All responses and pending recipients | Review, export, close, reopen and delete |
| Staff with `team_forms.responses` | All responses and pending recipients | Review and export |
| Other staff and clients | No responses | No action on that form |

Permissions combine. The API checks access on every request, including file downloads and spreadsheet exports. A spreadsheet lists every recipient, the submission time in UTC if answered, and answers in question order. File columns contain names only.

Deleting is permanent and typed out. It removes the questions, answers and files, answered or not, and leaves recipients' notices without a link. The request says how many people had answered when the person looked. If someone answers in between, the API refuses with 409 `form_changed` and nothing is deleted. A connected app can do the same only through [its own approval](mcp-form-deletion.md), which ships off.

## Storage and rollout

Apply migrations 0069 to 0071 before deploying the API. They add four agency-scoped tables with forced row-level security. Each recipient has one row per form. Submission locks the recipient row and takes a shared lock on the form so closing cannot race an answer. Uploads stay private until submission. Replacing a staged file, omitting it on submission or closing the form removes unused uploads.

Audit entries identify the action and form without recording answers. Keep the `forms.team` notification and `team_form` audit readers compatible when rolling back after the first send. Disable sends first, drain pending deliveries and preserve the new tables and private objects for recovery.

Run the API isolation suite in `apps/api/test/api/isolation/team-forms.test.ts` and the English and Arabic journeys in `apps/web/e2e/forms/team-forms.spec.ts` on desktop and phone. Connected apps use the [team form tools](mcp-team-forms.md).
