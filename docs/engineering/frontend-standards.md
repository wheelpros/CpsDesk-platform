# Frontend standards

A page coordinates a workflow. Extract a component when it owns a coherent interaction or view. Extract a hook for stateful behavior. Keep pure formatting outside React. Reuse TanStack Query keys and invalidate only relevant records on success. Isolate cached data across agency, session and permission changes.

See the [design system inventory](design-system-inventory.md) for shared UI families, ownership and reuse decisions.

- Reuse shared UI controls, semantic colors and the existing page, confirmation, toast and dialog patterns. Cover loading, empty, denied, error and retry states.
- Provide keyboard navigation, accessible names, focus restoration, reduced motion and legible contrast in agency themes. Test desktop and phone.
- Maintain matching area files, keys and interpolation tokens in ar, de, en, es, fr and it. Check server copy too. Preserve Arabic plural forms and logical spacing. Isolate mixed text inline using the AGENTS.md rules.
- Verify locales.test.ts, changed components, affected Playwright journeys and axe. Document whether browser responses were simulated.
