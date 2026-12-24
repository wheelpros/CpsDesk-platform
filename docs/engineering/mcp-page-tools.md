# Connected apps · page tools

`MCP_PAGE_TOOLS` covers what people can do on the portal's pages that the earlier switches left out. It is one switch for every page and starts off. While it is off no tool or area below exists, including the tools that join an older area.

Each tool calls the service its page calls, with the same permission checks. Reading tools return ten rows a page and text people typed comes back as untrusted. Every change follows the [confirmation rules](mcp-confirmed-changes.md): a summary with record names, a 15-minute expiry, a refusal when the record or the person's access moved on, and emails and notifications only after the change is saved.

A tool joins an older area only where that area's wording already covers it. Everything else has a new area, off until the Director allows it and the person approves it, so an existing approval gains nothing.

## Tools by page

| Page | Area | Tools | Rules |
| --- | --- | --- | --- |
| Dashboard | `team_work:read` | `list_team_work` | Needs the team overview. Posts, leads and reports appear only where the person could open them when they approved, and a change of role closes the area until they reconnect. |

## Left out

- **Dashboard calendar.** Only clients have one, and `my_calendar` already reads it. Staff read their own schedule with `list_meetings` and a project's dates with `get_project`.
- **Permanent deletion** of a client, project, post, file, folder, lead or inquiry stays in the portal.
- **Passwords, two-step sign-in, signed-in devices, account ownership, connected app settings and exports** stay in the portal.
