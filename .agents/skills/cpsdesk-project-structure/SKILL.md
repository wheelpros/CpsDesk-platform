---
name: cpsdesk-project-structure
description: "Choose locations for new modules, subfolders and files."
---

# Choose locations for new modules, subfolders and files

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/folder-structure.md). Stay within the requested scope and preserve unrelated edits.

1. Find two nearby examples under apps/api/src/modules or apps/web/src/features. Name the capability owning the new code.
2. Start with a local file. Introduce a subfolder when related parts change together. Promote to shared only after checking other callers and dependencies.
3. Trace an entry point to its implementation and test. Remove empty layers, duplicate exports and circular imports.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
