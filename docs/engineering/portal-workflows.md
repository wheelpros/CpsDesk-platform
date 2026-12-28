# Portal workflow guide

Use synthetic records in two agencies. Start with the affected role and repeat the denied case with the other agency. Record the result at the API boundary and in the portal. Use the [maintainer register](workflow-ownership.md) if they disagree.

## A menu badge survives a permission change

1. As an Acme Director, remove Messages for the Admin role. Keep the Acme and Beta admin sessions separate.
2. Refresh the menu in each session. Acme's next `GET /api/shell/counts` should omit `messages`. Beta retains its badge. A zero means the viewer has access with nothing waiting.
3. Restore the role setting and confirm the badge returns. If only one person differs, check the individual override. If the API response is correct but the screen is stale, inspect the session refresh and [browser cache tests](../../apps/web/src/app/query-client.test.ts).
4. Check the agency's Tracking history for the change and reset. See the [permission isolation test](../../apps/api/test/api/isolation/permissions.test.ts) and [menu decision](decisions/0005-menu-permissions.md).

## A project or assignment disappears

Check agency, staff membership, project visibility, then phase membership. A manager still needs the manager permission. A phase assignee must belong to the project. Whoever may manage the team of a phase or post can set anyone's progress; send a person's status only when the editor changed it. Reproduce with two assignees and save an editor change after one person updates progress. Verify both histories and the unaffected phase. Someone who can open a post or phase but not change a field was probably not given that [input](assigned-inputs.md), or it is locked. See [project visibility](../../apps/api/test/api/projects/project-visibility.test.ts) and [phase assignments](../../apps/api/test/api/projects/phase-assignments.test.ts).

## A client reports an unexpected approval

Identify whether the item is a form, a post or a phase. For a form, compare the version offered to the client with the submitted answers using the [form guide](../../README.md#client-forms). For a post or a phase, check the exact approval round and who was asked: only that person can answer. On the agency side, asking and taking an ask back need their own permission on top of access to the record: `content.ask_approval` for a post, plus being its publisher or on both the post and the client's team, and `tasks.ask_approval` for a phase, plus being able to edit it. Admins hold neither until the Director gives it. The first answer wins. A withdrawal restores the earlier state. Editing approved content changes its status and must not publish it automatically. A draft phase is visible to the client only while its approval covers it. See the [post](../../apps/api/test/api/content/approval.test.ts) and [phase](../../apps/api/test/api/projects/phase-approval.test.ts) approval tests.

## Two guests choose the same meeting slot

Use two synthetic booking links for the same opening. Only one booking should succeed. Check the host's appointment and both invitations in local Mailpit before retrying anything. Verify a withdrawn request cannot book a time. Keep guest links and tokens out of reports. See [booking tests](../../apps/api/test/api/meetings/booking-requests.test.ts).

## A connected app still appears after the portal closes

Distinguish a portal timeout from explicit sign-out. A timeout alone can leave an existing connection usable. Explicit sign-out closes the originating grant. An expired connection displays a reconnect prompt. Check the correct agency and connection before interpreting Tracking events. A refused request must stay refused even if recording fails.

Use [lifecycle tests](../../apps/api/test/api/isolation/mcp-lifecycle.test.ts) and the [localized reconnect test](../../apps/web/src/features/connected-apps/connection-row.test.tsx). Keep live authorization and rollout decisions in the [Phase 7 review](mcp-phase-7.md). No vendor testing or activation is needed for this guide.
