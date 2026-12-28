# CpsDesk engineering handbook

Use the repository instructions for every task. Choose the smallest set of skills that matches the change. The local skills are original CpsDesk workflows. They need no downloads, external hooks or plugin installation. An explicit path works when a client cannot discover skills automatically.

## Start here

- **Find the maintainer** using the [workflow ownership and escalation register](workflow-ownership.md).
- **Rehearse a handoff** using the [operator exercise](operator-handoff.md) and [portal guide](portal-workflows.md).

- **Plan a change** using [architecture](architecture.md), [folder structure](folder-structure.md) and [SOLID](solid-principles.md).
- **Write code** using [clean code](clean-code.md), [naming](naming-conventions.md), [backend](backend-standards.md), [frontend](frontend-standards.md) and [database](database-standards.md).
- **Protect behavior** with [security](security-standards.md), [testing](testing-standards.md) and [refactoring](refactoring-guide.md).
- **Review a patch** with the [checklist](code-review-checklist.md). Record durable choices under [decisions](decisions/0001-oauth-identities.md).
- **Review a release candidate** using the [build and decision procedure](candidate-review.md) and [regression baseline](regression-baseline.md). See the [P14 results and open decisions](p14-readiness.md).
- **Assigned inputs** decide what a teammate may change on a [post or phase](assigned-inputs.md).
- **Team forms** follow the [staff workflow and access rules](team-forms.md).
- **Directory connections** use the [shared gateway](mcp-gateway.md). See [operator setup](mcp-gateway-operations.md), [security](mcp-gateway-security.md) and the [demo and submission checklist](mcp-directory-submission.md).
- **Private demos** for visitors need the [demo keeper and a wildcard certificate](private-demos.md).
- **Demo requests** from the website arrive at the [sales desk](sales-desk.md), a site of its own.
- **Google sign-in** for every agency goes through the [shared sign-in service](shared-google-sign-in.md).
- **Connected app tools** follow the [release guide](mcp-release.md), [core reads guide](mcp-core-reads.md), [staff and permission changes](mcp-admin-changes.md), [team forms](mcp-team-forms.md), [deleting forms](mcp-form-deletion.md), [access decision](decisions/0006-mcp-access-by-area.md) and [image link guide](mcp-image-links.md).
- **Current work** follows the [Phase 7 readiness review](mcp-phase-7.md), [Phase 6 acceptance report](mcp-phase-6.md), [Phase 5 engineering review](mcp-phase-5.md) and [MCP registration plan](mcp-registration.md). General cleanup remains separate.
- **Agency subdomains** follow the [assessment](multi-tenancy/assessment.md) and [roadmap](multi-tenancy/roadmap.md).

## Skill catalog

| Skill | Use it to |
|---|---|
| [cpsdesk-engineering-standards](../../.agents/skills/cpsdesk-engineering-standards/SKILL.md) | Plan and verify a CpsDesk change across workspaces |
| [cpsdesk-clean-code](../../.agents/skills/cpsdesk-clean-code/SKILL.md) | Simplify tangled TypeScript flow and remove duplication |
| [cpsdesk-solid](../../.agents/skills/cpsdesk-solid/SKILL.md) | Evaluate responsibility, substitutability and dependency boundaries |
| [cpsdesk-refactoring](../../.agents/skills/cpsdesk-refactoring/SKILL.md) | Split oversized source files safely |
| [cpsdesk-project-structure](../../.agents/skills/cpsdesk-project-structure/SKILL.md) | Choose locations for new modules, subfolders and files |
| [cpsdesk-code-review](../../.agents/skills/cpsdesk-code-review/SKILL.md) | Review a diff against CpsDesk merge requirements |
| [cpsdesk-architecture-boundaries](../../.agents/skills/cpsdesk-architecture-boundaries/SKILL.md) | Check imports and ownership between API, web and shared packages |
| [cpsdesk-technical-debt](../../.agents/skills/cpsdesk-technical-debt/SKILL.md) | Prioritize CpsDesk maintenance without broadening feature work |
| [cpsdesk-typescript-standards](../../.agents/skills/cpsdesk-typescript-standards/SKILL.md) | Design strict TypeScript interfaces and narrowing |
| [cpsdesk-error-handling](../../.agents/skills/cpsdesk-error-handling/SKILL.md) | Map failures to safe HTTP, OAuth and MCP responses |
| [cpsdesk-performance](../../.agents/skills/cpsdesk-performance/SKILL.md) | Measure API latency, database work and React rendering |
| [cpsdesk-documentation](../../.agents/skills/cpsdesk-documentation/SKILL.md) | Update engineering guides and architecture decisions |
| [cpsdesk-tenant-isolation](../../.agents/skills/cpsdesk-tenant-isolation/SKILL.md) | Review agency boundaries for any new data path |
| [cpsdesk-permissions](../../.agents/skills/cpsdesk-permissions/SKILL.md) | Change staff, Director or client access rules |
| [cpsdesk-design-system](../../.agents/skills/cpsdesk-design-system/SKILL.md) | Build accessible branded CpsDesk UI with shared components |
| [cpsdesk-i18n](../../.agents/skills/cpsdesk-i18n/SKILL.md) | Add localized content including Arabic bidirectional layouts |
| [cpsdesk-database](../../.agents/skills/cpsdesk-database/SKILL.md) | Change Drizzle tables, queries, indexes and migrations |
| [cpsdesk-api-contracts](../../.agents/skills/cpsdesk-api-contracts/SKILL.md) | Evolve Zod request and reply shapes across the monorepo |
| [cpsdesk-testing](../../.agents/skills/cpsdesk-testing/SKILL.md) | Choose CpsDesk Vitest, Testcontainers and browser coverage |
| [cpsdesk-file-security](../../.agents/skills/cpsdesk-file-security/SKILL.md) | Review uploads, previews, downloads and storage keys |
| [cpsdesk-background-jobs](../../.agents/skills/cpsdesk-background-jobs/SKILL.md) | Change BullMQ, notifications or delayed processing |
| [cpsdesk-release](../../.agents/skills/cpsdesk-release/SKILL.md) | Prepare a CpsDesk CI, image, migration or rollback review |
| [cpsdesk-legacy-parity](../../.agents/skills/cpsdesk-legacy-parity/SKILL.md) | Compare CpsDesk behavior against the legacy PHP portal |
| [senior-architect](../../.agents/skills/senior-architect/SKILL.md) | Record an architecture choice for a cross-module CpsDesk change |
| [senior-backend](../../.agents/skills/senior-backend/SKILL.md) | Plan a NestJS or Fastify vertical slice |
| [senior-frontend](../../.agents/skills/senior-frontend/SKILL.md) | Design a typed React feature in the Vite portal |
| [senior-security](../../.agents/skills/senior-security/SKILL.md) | Threat model a feature and design defensive acceptance tests |
| [database-designer](../../.agents/skills/database-designer/SKILL.md) | Design a relational model and efficient access paths |
| [migration-architect](../../.agents/skills/migration-architect/SKILL.md) | Plan a compatible schema rollout with recovery |
| [senior-qa](../../.agents/skills/senior-qa/SKILL.md) | Plan regression coverage for a CpsDesk user journey |
| [senior-devops](../../.agents/skills/senior-devops/SKILL.md) | Review build reproducibility, CI and deployment readiness |
| [pw-review](../../.agents/skills/pw-review/SKILL.md) | Review Playwright journeys for reliability and useful assertions |
| [a11y-audit](../../.agents/skills/a11y-audit/SKILL.md) | Verify portal accessibility and RTL behavior |
| [senior-secops](../../.agents/skills/senior-secops/SKILL.md) | Review operational resilience, telemetry and security controls |
| [mcp-builder](../../.agents/skills/mcp-builder/SKILL.md) | Review MCP transport and OAuth interoperability for CpsDesk |
| [code-reviewer](../../.agents/skills/code-reviewer/SKILL.md) | Perform a TypeScript code review for correctness and maintainability |
| [tech-debt-tracker](../../.agents/skills/tech-debt-tracker/SKILL.md) | Build an evidence-based refactoring backlog |
| [tdd-guide](../../.agents/skills/tdd-guide/SKILL.md) | Drive a change through Vitest red green refactor |
