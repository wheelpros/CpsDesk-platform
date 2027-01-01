# Connected apps · staff, permissions and phase deletion

Step 8 adds seven tools to [shared changes](mcp-shared-changes.md). Each prepares a proposal. The app must display the entire summary as untrusted plain text, ask for agreement and use the [existing confirmation procedure](mcp-confirmed-changes.md). An app relays the decision. The server cannot independently verify the conversation.

## Separate approvals

The release switch, Director policy for the specific app, personal approval and current portal access must all allow the action. The following choices start unticked. Older approvals retain their previous limits.

| Choice | Portal rule | Tools |
| --- | --- | --- |
| `staff:write` | Settings → Staff, `staff.manage` | `add_staff`, `update_staff`, `set_staff_active`, `assign_staff_to_manager` |
| `permissions:write` | Settings → Roles and permissions, `permissions.manage` | `set_role_permissions`, `set_staff_permissions` |
| `phase_deletion:write` | Projects, `pages.projects` and permission to edit the visible phase | `delete_phase` |

Only the Director manages staff, permissions and company settings. `staff.manage`, `permissions.manage` and `settings.manage` cannot be granted to a role or a person, and older grants are ignored, so these choices are offered to the Director alone. Nobody can edit the Director here or assign that role.

Staff and permission approvals record the approving role. A different role requires fresh approval for these choices. Phase deletion uses only the project visibility and editing rights held both at approval and at the time of the call. Granting a person more rights through Settings or a confirmed change does not expand existing approvals.

## What to review

- **Invite staff.** Supply the name, email, assignable role, department and manager. Use `null` for no department or manager. Check the email before confirming. Only the normal invitation email carries the account setup link. The tool accepts no password.
- **Edit staff.** Supply the staff ID and the complete new name, role, department and manager. An email is corrected with `change_staff_email`, one of the [page tools](mcp-page-tools.md), and the photo stays in Profile. To change just the manager, use `assign_staff_to_manager` with `id` and `reportsToId`. A null manager clears the assignment. A reporting cycle is refused. A role that would give a client a second Account Manager is refused too: Settings asks which of the two stays.
- **Account status.** Check the named person and current status. Deactivation ends open sessions. What they hold stays in their name unless `handOverToId` names an active colleague who has signed in. The summary says how many clients, projects, reviews and meetings they hold and how many would move, and it expires when that changes. Work the colleague may not hold stays where it is. Reactivation does not reopen those sessions.
- **Permissions.** Each entry in `changes` identifies a permission and an `allowed` choice. For role changes include the role on each entry. For a personal change include the person's ID once. A null choice restores the role default or removes a personal override. Each entry shows the name Settings uses, what the choice was and what it will be. Duplicate choices and unknown keys are refused. Split a large batch if its complete summary exceeds the confirmation limit.
- **Delete a phase.** Supply `projectId` and the phase `id`. The summary names the project and phase and lists the files and assigned people. This is permanent. Creating or editing phases does not grant deletion.

## Confirmation and recovery

The proposal is valid for 15 minutes. Confirmation rechecks current access, rebuilds the names and current record from portal data and compares them with what was approved. A changed assignment, new file, changed permission or different role default can require a new proposal. The change, Tracking event, call history and receipt commit together. A replay returns the receipt without repeating the write.

Invitation delivery and removal of stored phase files start after commit. If the transaction rolls back, the invitation stays unsent and the files remain. Delivery and physical file cleanup are best effort. If a process stops after commit, check the portal and delivery or storage records before taking further action.

## Rollout and rollback

1. Deploy with `MCP_ADMIN_CHANGES` off. No new schema migration is required. Keep the Step 4 confirmation migrations and expiry worker in place.
2. On an approved demo agency, the feature requires `MCP_PILOT`, `MCP_CORE_READS`, `MCP_CONFIRMED_CHANGES`, `MCP_SHARED_CHANGES` and `MCP_ADMIN_CHANGES`. Set the same flags on every replica. Staff reads remain a separate option.
3. Allow only the needed choices per app and approve a fresh connection. With all Step 5 tools and these seven enabled, a fully approved Director can discover 97 tools. Follow every `nextCursor` in `tools/list`. Verify both real hosts separately before wider release.
4. To withdraw these tools, disable the specific area or turn off `MCP_ADMIN_CHANGES` across replicas. This blocks pending administrative proposals. Completed changes remain. Re-enabling can restore previous approvals. Disconnect grants to end them permanently. Before rolling back to an older binary, remove the new scopes from policy and disconnect affected grants.

## Regression coverage

The API isolation suites `mcp-admin-access`, `mcp-admin-changes` and `mcp-phase-deletion` exercise two replicas, foreign records, Director-only permissions, stale confirmations, replay and rollback. The consent browser tests and Connected Apps journeys cover unticked approvals, keyboard use, localization and accessibility.
