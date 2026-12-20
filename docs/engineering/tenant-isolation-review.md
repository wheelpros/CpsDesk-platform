# P6 tenant isolation review

This review covers how a Director changes permissions, how an owner sets notification preferences and how the API delivers unread message summaries. It also maps the supporting controls and the evidence needed outside these flows. The patch adds regression tests and documentation. It changes no permission, schema, worker configuration, external integration or MCP capability.

## What to check across two agencies

Use [the two-agency fixture](../../apps/api/test/api/support/two-agencies.ts). It starts a disposable API and PostgreSQL database with Acme and Beta. Each actor uses their own agency host. The tests use synthetic records and a recording mailer.

### Director choices and tracking

The [settings controller](../../apps/api/src/modules/settings/permissions/permissions-settings.controller.ts) requires permission management access and parses the change. The [service](../../apps/api/src/modules/settings/permissions/permissions-settings.service.ts) checks the acting staff member and the role or person being changed. The [repository](../../apps/api/src/modules/settings/permissions/permission-choices.repository.ts) saves the choice and its audit event in the same tenant transaction.

- [Permission changes](../../apps/api/test/api/isolation/permissions.test.ts) start with the same admin role in both agencies. Each Director enables announcement sending and resets it in turn. The test checks the effective permission reported to both admins after every change.
- A Beta Director assigns and resets an individual project visibility override. The response must identify the selected person, the source of the choice and the role default. Acme's admin and settings history stay unchanged.
- Each change and reset must appear in the correct agency's settings history. Check the Director, target, action, browser channel and change count. The [tracking presenter](../../apps/api/src/modules/audit/presenting/audit-event.ts) controls which event fields the portal receives.

The current-user response describes what the UI can display. Pair these cases with [server action checks](../../apps/api/test/api/settings/permissions-settings.test.ts) and [shared policy tests](../../packages/permissions/test) when changing authorization.

### Client and staff notification preferences

The [controller](../../apps/api/src/modules/notifications/preferences/preferences.controller.ts) supplies the current person and agency. [NotificationReaders](../../apps/api/src/modules/notifications/notification-readers.ts) distinguishes staff access and client ownership. The [service](../../apps/api/src/modules/notifications/preferences/preferences.service.ts) limits choices to the person's categories. The [repository](../../apps/api/src/modules/notifications/preferences/preferences.repository.ts) stores sound and channel choices per person in the tenant transaction.

The [preference regression](../../apps/api/test/api/isolation/notifications.test.ts) changes the same category for two client owners. Re-read each choice and check the same agency's staff settings separately. The [single-agency cases](../../apps/api/test/api/notifications/preferences.test.ts) cover defaults, supported categories and teammate eligibility.

### Delayed delivery and privacy

Unread message email is a separate setting from notification categories. The [digest handler](../../apps/api/src/modules/messages/digest/unread-digest.service.ts) receives agency and user IDs. It reads current preferences and visible unread chats, resolves the active agency and prepares the recipient's email. The [settings repository](../../apps/api/src/modules/messages/digest/message-settings.repository.ts) stores when delivery last occurred.

The [digest regression](../../apps/api/test/api/isolation/message-digests.test.ts) creates a conversation in each agency and changes one owner's preference after the messages arrive. The first delivery goes to Acme. When Beta opts back in, only Beta receives a new email. Check that both text and HTML contain the correct agency link and omit all message previews.

The test invokes the handler directly. The [Redis test](../../apps/api/test/api/platform/delayed-jobs.test.ts) separately checks duplicate scheduling. These cases do not establish delivery guarantees across worker restarts or through a real mail provider.

## Supporting controls and evidence

The following references identify review owners and regression suites. A source reference alone does not certify a deployment or demonstrate that a suite ran.

| Area                                  | Policy and evidence                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Agency, authentication and sessions   | [API composition](../../apps/api/src/app.module.ts) orders tenant, origin, authentication and permission guards. Review [session handling](../../apps/api/src/core/auth/sessions) and [agency lifecycle](../../apps/api/test/api/platform/agencies) alongside the [agency security assessment](multi-tenancy/security.md).                                                                                                           |
| Roles and resource ownership          | [Permission decisions](../../packages/permissions/src/decide.ts) distinguish staff, Director, role defaults and individual choices. Pair [holder checks](../../apps/api/test/api/platform/permission-holders.test.ts) with the owning service's resource rules and [database isolation tests](../../packages/db/test/rls.test.ts).                                                                                                   |
| Uploads, downloads and object storage | [Library uploads](../../apps/api/src/modules/library/files/library-files.service.ts) and [file access](../../apps/api/src/modules/library/content/file-content.service.ts) use the library viewer and tenant repositories. Review [library isolation](../../apps/api/test/api/isolation/library.test.ts) and [file handling](../../apps/api/test/unit/core/storage) separately from hosted storage policy.                           |
| Input, output and limits              | Use [shared schemas](../../packages/contracts/src) for ordinary API requests and replies. Check [rich text](../../apps/api/test/unit/core/rich-text.test.ts), [email rendering](../../apps/api/test/unit/core/email) and [API limits](../../apps/api/test/api/platform/hardening.test.ts) at their respective boundaries.                                                                                                            |
| OAuth, MCP and external integrations  | Follow [registration policy](mcp-registration.md) and [client evidence](mcp-client-compatibility.md). The [pilot registry](../../apps/api/src/modules/mcp/mcp.service.ts) limits registration to eligible whoami callers. Local policy tests cannot establish live provider behavior. No webhook delivery or external callback was exercised here. Confirm any separate webhook inventory with the integration owner before release. |
| Logging, secrets and dependencies     | Keep [audit presentation](../../apps/api/src/modules/audit/presenting) separate from [operational logging](../../apps/api/src/core/logging). Check [redaction](../../apps/api/test/unit/mcp/logging.test.ts) with synthetic data. Require the [CI checks](../../.github/workflows/ci.yml) for the proposed revision. Runtime secret provisioning and rotation require independent operations evidence.                               |

## Reproduce the core cases

From the workspace root with installed dependencies and Docker available, run the following commands.

```sh
pnpm --filter @cpsdesk/api... run build
pnpm --filter @cpsdesk/permissions exec vitest run
pnpm --filter @cpsdesk/db exec vitest run test/rls.test.ts
pnpm --filter @cpsdesk/api exec vitest run \
  test/api/isolation/permissions.test.ts \
  test/api/isolation/notifications.test.ts \
  test/api/isolation/message-digests.test.ts \
  test/api/isolation/audit.test.ts \
  test/api/settings/permissions-settings.test.ts \
  test/api/notifications/preferences.test.ts \
  test/api/messages/digest.test.ts --maxWorkers=2
```

## Integration and rollback

Recheck the selected cases after integrating any changes to permission queries, transaction handling or recipient selection. Keep the P5 database work separate. Require independent review and branch CI before merging. A hosted demo rehearsal and any production decision remain separate. To roll back, revert the relevant test commits and update this guide. Remove the audit assertions before reverting the permission fixture they use. There is no data migration.
