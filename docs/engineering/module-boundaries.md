# Module ownership and dependency review

P1 compared the agency subdomains merge [#47](https://github.com/wheelpros/CpsDesk-platform/pull/47) (`cadaf91`) with the repository changes in this branch. Keep one deployment and use the existing feature boundaries. The owners below are code responsibilities. They do not assign people or change permissions.

## Before P1

The diagram follows a tenant request and the invitation dependency that crossed layers. Arrows represent calls or imports.

```mermaid
flowchart LR
  Web[Web feature] --> HTTP[Fastify and Nest guards]
  HTTP --> Controller --> Service[Domain service]
  Service --> Repo[Feature repository]
  Repo -->|withTenant| Helper[Query helper in ordinary .ts file]
  Helper --> DB[(PostgreSQL)]
  Service -->|Invitation days only| Issue[Invitation writer]
  Repo -->|Same transaction| Issue
  Issue --> DB
  Web --> Contracts[Shared contracts]
  Controller --> Contracts
```

The existing repositories already supplied the transaction. Ten helpers executed queries without the filename used to identify that responsibility. Three services also depended on the invitation writer for pure constants. Moving the transaction or adding a provider per helper would introduce an extra boundary without fixing either dependency.

## Target and implementation

The repository and policy changes below are implemented. The dashed path is the rule for future approved tools. It does not enable an MCP capability.

```mermaid
flowchart LR
  Web[Web feature] --> HTTP[Fastify and Nest guards] --> Controller
  Web --> Contracts[Shared contracts]
  Controller --> Contracts
  Controller --> Service[Domain service]
  MCP[Validated MCP request] --> Who[whoami from principal]
  MCP -.->|Future domain tools| Service
  Service --> Policy[Pure policy]
  Service --> Repo[Owning repository]
  Repo --> Policy
  Repo -->|withTenant| Helper[Same transaction in .repository.ts]
  Helper --> DB[(PostgreSQL)]
  Repo -->|Audit in transaction when required| DB
  Service -->|After commit| Jobs[Delayed jobs]
  Jobs --> Worker[Worker rechecks eligibility]
```

### Dependency rules

1. Web features consume shared UI, contracts, permission helpers and theme. The API owns authorization. Keep browser code independent of API implementation and database packages.
2. Controllers handle transport. Services apply business decisions. The owning repository controls agency scope, locks, writes and audit. Pass the existing transaction down to query helpers. See [decision 0004](decisions/0004-tenant-query-ownership.md).
3. Keep pure constants and rules free of persistence dependencies. The API may use contracts, permissions, theme and database packages. Keep packages independent of applications and tooling out of runtime paths.
4. [AppModule](../../apps/api/src/app.module.ts) wires Nest providers, configuration and global guards. Resolve tenant, origin, authentication and permissions in that order where applicable. Keep agency provisioning separate from tenant requests. Supply replaceable identity, mail, storage and push adapters through the composition root.
5. [JobsModule](../../apps/api/src/core/jobs/jobs.module.ts) supplies local or Redis-backed BullMQ jobs through one token. For deferred effects, commit first and recheck the agency, actor and record before delivery.
6. The MCP pilot is conditional. [McpService](../../apps/api/src/modules/mcp/mcp.service.ts) registers the tools that [ToolRegistry](../../apps/api/src/modules/mcp/registry/tool-registry.ts) offers the caller, which today is only `whoami`. Each module declares its own tools with the access area they need, as [decision 0006](decisions/0006-mcp-access-by-area.md) describes. The unregistered [summary reader](../../apps/api/src/modules/dashboard/my-work/summary.mcp.ts) illustrates reuse of schedule and notification services. Keep access checks at the adapter and business rules in domain services.

## Ownership matrix

API names refer to `apps/api/src/modules` and web features to `apps/web/src/features` unless a different directory is given.

| Area                          | API or package                                         | Web                                              | Responsibility                                                                       |
| ----------------------------- | ------------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Composition                   | API entry files, `src/core`, health                    | Web entry, `src/app`, auth                       | Bootstrap, configuration, guards, infrastructure and session display                 |
| Agency lifecycle              | `src/platform/agencies`, `src/cli`, agency, sign-up    | App bootstrap                                    | Provisioning and host lifecycle in platform code, tenant context in the request path |
| Identity and administration   | profile, settings, help-center, clients                | profile, settings, help-center, clients          | Staff, client relationships, invitations, account rules and the Help Center          |
| Integrations                  | connected-apps, oauth, mcp                             | connected-apps                                   | Grants, OAuth protocol and approved tool adapters respectively                       |
| Work overview                 | dashboard, shell                                       | dashboard, app shell                             | Personal and team projections, menu counts and navigation                            |
| Delivery                      | projects, content, reports                             | projects, content, reports, tracking             | Phase state, publishing, approvals, activity and reporting                           |
| Intake                        | forms, inquiries                                       | forms, inquiries                                 | Form definitions, submissions, leads and assignments                                 |
| Communication                 | announcements, messages, notifications, meetings, live | announcements, messages, notifications, meetings | Conversations, notices, schedules and realtime delivery                              |
| Media                         | library, photos                                        | files                                            | File metadata and access, with storage adapters in core                              |
| Agreements                    | contracts                                              | contracts, documents                             | Contract text, signatures and templates. The documents feature composes both tabs    |
| Audit                         | audit                                                  | Consuming views                                  | Event reads and audit conventions, with writes owned by the originating transaction  |
| Demo                          | demo, `src/showcase`                                   | demo                                             | Demo workflows and fixture generation                                                |
| Presentation                  | `packages/theme`                                       | `src/shared`, `src/locales`                      | Reusable components, localization and theme values                                   |
| Shared policy and wire format | `packages/permissions`, `packages/contracts`           | Consumers                                        | Pure decisions and input/output schemas                                              |
| Data and tooling              | `packages/db`, `packages/config`                       | Tooling only                                     | Schema, migrations and tenant primitives in db, build configuration in config        |

## Coupling and evidence

The scan covered tracked TypeScript and TSX in application and package source trees, excluding `*.test.ts(x)`. It resolved relative, web alias and workspace references and compared the emitted API's literal relative CommonJS imports. Counts are import declarations or re-exports, not distinct imported symbols.

| Measure                                               | PR #47 |    P1 |
| ----------------------------------------------------- | -----: | ----: |
| Source files                                          |  1,864 | 1,865 |
| Static value references                               |  6,794 | 6,797 |
| Emitted API relative imports                          |  2,192 | 2,195 |
| Multi-file cycles in static value graph / emitted API |  0 / 0 | 0 / 0 |
| Strongly connected groups including type-only imports |     14 |    14 |
| Helpers flagged outside repository filenames          |     10 |     0 |

Type-only references disappear from runtime output. For example, [Team Work tasks](../../apps/api/src/modules/dashboard/team-work/team-other-tasks.repository.ts) imports the assignment row type from its caller. The 14 groups retained their membership after accounting for renames. Grouping files by directory also produces reciprocal links through composition and configuration. Neither observation establishes a runtime cycle. Dynamic resolution, Nest provider graphs and third-party code require separate review.

| Observed dependency                                                                                            | Assessment and next decision                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard imports reports (5), projects (4), photos (3), content (2) and meetings (1)                          | A projection needs several domains. Reuse scope and viewer rules. Introduce an owner-provided read interface if another consumer starts copying the same restrictions.                                                                                                              |
| Connected apps imports OAuth 28 times, OAuth imports connected apps twice                                      | Changes can affect both protocol and grant policy. Review the reverse dependencies together before changing either interface. Keep grant decisions with connected apps.                                                                                                             |
| Eleven feature imports reach into the web app                                                                  | All use shell queries, across forms, inquiries, messages, notifications, reports, the sales desk and team forms. On the next shell change, share the counts query key and keep polling and session refresh in the app. Verify invalidation and navigation before moving it.         |
| Web shared contains 132 source files                                                                           | File count alone does not establish overload. Keep workflow-specific code with its first consumer. Require shared behavior and a second consumer before promoting it.                                                                                                               |
| [Report work](../../apps/api/src/modules/reports/work/work.service.ts) passes a transaction through a callback | The service can see a persistence type. The repository controls the transaction. Consider a narrower operation only if the callback starts owning queries or lock order.                                                                                                            |

## Incremental migration and review

1. Establish the agency-subdomains baseline. Make the dashboard fixture independent, then test permission changes and isolation between agencies.
2. Move My Work and Team Work separately. Follow with post cards, rounds, teammates, inquiry questions, inquiry summaries, client locking and phase completion. Keep each helper and its imports in one commit.
3. Separate invitation lifetimes, then move issuance. Keep teammate, client and staff lifetimes at 3, 7 and 7 days respectively. Compare the query bodies and public contracts against the baseline.
4. Enforce the naming rule after existing callers comply. Review any lint exception manually. Run the affected API and database suites, build, type check, lint and check unused dependencies.
5. Require independent review and CI on the proposed branch before integration. Treat web shell and OAuth follow-ups as separate decisions with focused tests. A new package or service needs evidence of an independent lifecycle or workload. Keep deployment and agency-host rehearsals separate from this code review.

Rollback is code-only. Follow the [decision's reverse order](decisions/0004-tenant-query-ownership.md#revisit-and-rollback). Preserve the independent dashboard regression cases.
