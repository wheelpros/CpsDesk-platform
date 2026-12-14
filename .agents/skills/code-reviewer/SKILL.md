---
name: code-reviewer
description: "Perform a TypeScript code review for correctness and maintainability."
---

# Perform a TypeScript code review for correctness and maintainability

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/code-review-checklist.md). Stay within the requested scope and preserve unrelated edits.

1. Read the diff, its direct callers and existing tests. Establish contracts and expected failure semantics.
2. Look for broken narrowing, unhandled promises, missing cleanup, stale caches, hidden side effects and boundary violations. Rank issues by demonstrable effect.
3. Give a concrete failure scenario, file and line, focused correction and regression test per finding. Report residual gaps even when no issues are found.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
