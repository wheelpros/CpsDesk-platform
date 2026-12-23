# Refactoring guide

Start with a specific maintenance problem. A file near the size limit is a useful place to look. A duplicated permission check or misplaced transaction can deserve earlier attention.

1. List callers, exported signatures, observable errors and side effects. Check recent failures and existing tests. Identify a coherent responsibility to move.
2. Write or run characterization cases for allowed, denied and missing records. Capture redirect, event and rollback behavior where relevant.
3. Extract a pure rule or dedicated collaborator in a small diff. Preserve transaction boundaries and cleanup. Keep DTOs, imports, authorization and logging compatible.
4. Check the import graph, focused tests and the end-to-end entry point. Remove obsolete code. Compare the result to the original acceptance cases.
5. Stop when the requested outcome is met. Record optional cleanup with location, impact, risk, test and exit condition.

## Example

Separate an OAuth lookup from a consent service by passing a resolved client to the interaction. Keep the protocol ID for the provider and the application ID for policy. Verify mismatched clients fail even if an application label is identical. This proves the extraction preserved the security boundary.

## P2 examples from the API

### Meeting responses

The [response rules](../../apps/api/src/modules/meetings/rules/meeting-responses.ts) take the viewer, meeting facts, requested action and current time. They return either a refusal or the change, audit action and notification event. Both services resolve visibility before calling the rules and notify the other side only after a successful versioned write.

- A client asks without a time. [Setting one](../../apps/api/src/modules/meetings/rules/meeting-timing.ts) updates the same meeting: asking turns it into a staff proposal, booking confirms it. A database check keeps every confirmed or staff meeting timed.
- Staff confirmation keeps the assigned host or assigns the answerer. Only a staff confirmation can require a new availability check. A client answer leaves the host and reservation alone.
- Cancellation and withdrawal both store `cancelled`. They have distinct eligibility rules and audit events. Keep those distinctions when changing the [response tests](../../apps/api/test/unit/modules/meetings/meeting-responses.test.ts).
- Verify [denied and stale answers](../../apps/api/test/api/meetings/meetings.test.ts) leave the version and outgoing mail unchanged. [Cross-agency requests](../../apps/api/test/api/isolation/meetings.test.ts) must return the same 404 as a missing record.

### Project and phase edits

[Project file changes](../../apps/api/src/modules/projects/files/project-files.service.ts) use `ProjectsService.editable` for images and `PhasesService.editable` for phase files. Each method resolves staff access and visibility before checking edit rights. The caller can reuse the returned records. Notes and deletion retain their own checks.

Run the [file tests](../../apps/api/test/api/projects/project-files.test.ts) with disposable storage. An editor can remove an image. A viewer without edit rights gets 403, and a phase under the wrong project gets 404. The original file must remain downloadable after either refusal.
