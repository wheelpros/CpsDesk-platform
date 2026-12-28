# Assigned inputs

Each person on a post or a project phase is given the inputs they fill in, and can change only those. The rule lives on the server, so the portal and connected apps share it.

## Who can do what

| Person | What they can change |
| --- | --- |
| Editors: the Director, the author, and whoever may edit it by permission | The whole form, including who fills in what |
| A teammate who isn't an editor | Their inputs, their progress, their estimate and their note, on the Edit page |
| Anyone else on the staff | Nothing |

A post's inputs are the caption, link, images, client files, team images and team files. A phase has a description and a cover as well as the link, client images and files, and team images and files. Someone given none can still update their progress and note. People assigned before this existed have none until an editor ticks them.

- The details page and the dashboard only show progress, estimates and notes. The dashboard also names the inputs still empty.
- Teammates see a draft they are on and are told when they are added.
- Choosing Done needs every input they were given to hold something. An editor may still set someone's progress freely, and may publish with inputs missing; the form says what is missing.
- Inputs lock while the client is reviewing, and once a post is scheduled or published or a phase is live. They open again when the client asks for changes. Progress, estimate and note stay open throughout.

## Where it lives

- Contracts: [`shared/assigned-inputs.ts`](../../packages/contracts/src/shared/assigned-inputs.ts), with the lists in `content/inputs.ts` and `phases/inputs.ts`.
- The rule: [`planOwnPart`](../../apps/api/src/modules/assignments/own-part.ts) decides what a teammate may save. The post and phase repositories apply its plan under the record's lock.
- Saving: `PUT …/my-part` sends the texts, progress, estimate and note at once. Each text carries what it said when it was opened (`from`), so two people sharing one input can't overwrite each other: the later save gets a 409. Files go through the usual file routes, which check the same inputs and lock.
- Screens: [`work-form/own-part`](../../apps/web/src/features/work-form/own-part) and [`work-form/inputs`](../../apps/web/src/features/work-form/inputs), shared by posts and phases.

| Refusal | Code |
| --- | --- |
| Not on the team, or the input wasn't given to them | 403 |
| The inputs are locked | 409 `inputs_locked` |
| Someone else changed the same input first | 409 `input_changed` |
| Done with inputs still empty | 422 `inputs_missing` |

## Checks

[Posts](../../apps/api/test/api/content/own-part.test.ts), [phases](../../apps/api/test/api/projects/own-part.test.ts), [connected apps](../../apps/api/test/api/isolation/mcp-post-inputs.test.ts) and the [browser journey](../../apps/web/e2e/own-part.spec.ts).
