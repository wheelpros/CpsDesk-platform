# Refactoring guide

Start with a specific maintenance problem. A file near the size limit is a useful place to look. A duplicated permission check or misplaced transaction can deserve earlier attention.

1. List callers, exported signatures, observable errors and side effects. Check recent failures and existing tests. Identify a coherent responsibility to move.
2. Write or run characterization cases for allowed, denied and missing records. Capture redirect, event and rollback behavior where relevant.
3. Extract a pure rule or dedicated collaborator in a small diff. Preserve transaction boundaries and cleanup. Keep DTOs, imports, authorization and logging compatible.
4. Check the import graph, focused tests and the end-to-end entry point. Remove obsolete code. Compare the result to the original acceptance cases.
5. Stop when the requested outcome is met. Record optional cleanup with location, impact, risk, test and exit condition.

## Example

Separate an OAuth lookup from a consent service by passing a resolved client to the interaction. Keep the protocol ID for the provider and the application ID for policy. Verify mismatched clients fail even if an application label is identical. This proves the extraction preserved the security boundary.
