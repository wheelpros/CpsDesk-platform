# Folder structure

Find the feature owner before choosing a filename. Start with nearby siblings. Group files when a specific workflow gains its own UI, policies, queries or tests.

| Concern | Existing location | Example |
|---|---|---|
| API capability | apps/api/src/modules | projects/phases or connected-apps/grants |
| Infrastructure | apps/api/src/core | storage/upload or jobs |
| Web workflow | apps/web/src/features | projects/detail, projects/form and projects/dialogs |
| Reusable presentation | apps/web/src/shared | ui, theme and dictation |
| Wire schemas | packages/contracts/src | connected-apps/requests.ts and replies.ts |
| Durable models | packages/db/src/schema | connected-apps/grants.ts |
| API isolation | apps/api/test/api/isolation | mcp.test.ts with focused cases in mcp/ |

## How to split a feature

Keep its public entry point stable. Move cohesive operations together, such as approval and revocation under grants/. Use a separate policy file for pure decisions used in more than one flow. Avoid a folder per class, generic dumping grounds and chains of index files. If a helper gains a second consumer, confirm its behavior is truly shared before promoting it.

## Meetings and project files

- Keep calendar reads in [MeetingsRepository](../../apps/api/src/modules/meetings/meetings.repository.ts). Staff and client services send inserts and versioned changes to [MeetingWritesRepository](../../apps/api/src/modules/meetings/meeting-writes.repository.ts). A time claim, the mutation and its audit event belong in the same tenant transaction. [Conflict handling](../../apps/api/src/modules/meetings/meeting-changes.ts) stays outside the pure response rules.
- Change [meeting recipient selection](../../apps/api/src/modules/meetings/notify/meeting-recipients.ts) when the audience changes. The notifier supplies the fallback lookup for unnamed staff and handles delivery preferences, invitations and email.
- Keep [file purposes](../../apps/api/src/modules/projects/files/project-file-purposes.ts) shared between the controller and [upload preparation](../../apps/api/src/modules/projects/files/prepare-project-file.ts). That keeps size limits, image conversion and download disposition consistent. The file service checks edit access before preparing bytes and owns cleanup after storage operations.

## Test ownership

Keep a workflow's setup beside its tests. For example, [meeting responses](../../apps/api/test/api/meetings/meeting-responses.test.ts), [project visibility](../../apps/api/test/api/projects/project-visibility.test.ts) and [phase assignments](../../apps/api/test/api/projects/phase-assignments.test.ts) each run with their own application and seeded database. Each suite registers its fixture once and reads it inside the test after setup. Keep the [multipart fixture](../../apps/api/test/api/projects/project-file-fixture.ts) local to the file suite so unrelated project tests can run without S3.

When moving cases, compare full test names and results before and after the split. Run both the affected feature suites and their cross-agency cases under `apps/api/test/api/isolation`.
