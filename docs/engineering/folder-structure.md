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
