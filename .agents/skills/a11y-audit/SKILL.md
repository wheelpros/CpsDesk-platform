---
name: a11y-audit
description: "Verify portal accessibility and RTL behavior."
---

# Verify portal accessibility and RTL behavior

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/frontend-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Map the interaction order, landmarks, accessible names, errors and focus restoration. Check the tenant theme against tokens.
2. Exercise keyboard-only navigation, zoom, reduced motion, RTL and form announcements. Pair automated axe results with manual checks.
3. Report affected view, user impact, applicable WCAG requirement, reproduction and retest. Avoid claiming conformance from automated checks alone.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
