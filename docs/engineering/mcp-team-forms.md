# Connected apps · team forms

Five tools and two prompts bring [team forms](team-forms.md) to connected apps. Changes use the [existing confirmation procedure](mcp-confirmed-changes.md): the app shows the whole summary, asks, and confirms once.

## Separate approvals

The release switch, Director policy for the app, personal approval and current portal access must all allow the call. The three choices start unticked.

| Choice | Portal rule | Tools |
| --- | --- | --- |
| `team_forms:read` | Any staff member, within the forms they sent or received | `list_team_forms`, `get_team_form` |
| `team_forms:write` | `team_forms.send` | `send_team_form`, `close_team_form` |
| `team_form_answers:write` | Any staff member who received the form | `answer_team_form` |

Approval freezes `team_forms.responses` and Director reach. Someone who gains either later must approve the app again before it can read everyone's answers or close a colleague's form. Losing one applies to the next call. Someone whose send permission ends can still close their own forms in the portal, not through an app.

## Reading

`get_team_form` returns ten questions a page and the caller's own answers to them. When `canReadAll` is true, `people` lists recipients and whether they answered. Pass one `userId` as `personId` to read that person's answers. One person at a time keeps long answers within the 64 KiB reply limit. Files show only as `hasFile`.

## Changing

- **Send.** Choose `everyone`, roles, people, or roles and people. The summary gives the recipient count and up to ten names. Person IDs come from `list_message_people`, which needs `messages:read`. Repeating a confirmation sends nothing new.
- **Close or reopen.** Set `closed`. The summary shows how many answered and how many are still waiting. An answer that arrives first needs a fresh summary.
- **Answer.** The summary shows each question beside its answer. Answers are final. A form with a required file is refused and must be answered in the portal.

Deleting a team form is a [separate approval](mcp-form-deletion.md).

The prompts `fill_in_team_form` and `team_form_answers` appear only when every tool they use is approved.

## Rollout and rollback

1. Apply migrations 0069 to 0071, then deploy with `MCP_TEAM_FORMS` off.
2. The switch also needs `MCP_CORE_READS`, `MCP_STAFF_READS`, `MCP_CONFIRMED_CHANGES` and `MCP_SHARED_CHANGES`. Set the same flags on every replica. With every area enabled a fully approved Director can discover 110 tools.
3. To withdraw the tools, turn off `MCP_TEAM_FORMS`. Pending team form proposals can no longer apply. Completed changes remain. Other approvals keep working.

The API isolation suite `mcp-team-forms` covers foreign records, approval limits, stale summaries, replay and rollback.
