# Frontend standards

A page coordinates a workflow. Extract a component when it owns a coherent interaction or view. Extract a hook for stateful behavior. Keep pure formatting outside React. Reuse TanStack Query keys and invalidate only relevant records on success. Isolate cached data across agency, session and permission changes.

See the [design system inventory](design-system-inventory.md) for shared UI families, ownership and reuse decisions.

- Reuse shared UI controls, semantic colors and the existing page, confirmation, toast and dialog patterns. Cover loading, empty, denied, error and retry states.
- Provide keyboard navigation, accessible names, focus restoration, reduced motion and legible contrast in agency themes. Test desktop and phone.
- Maintain matching area files, keys and interpolation tokens in ar, de, en, es, fr and it. Check server copy too. Preserve Arabic plural forms and logical spacing. Isolate mixed text inline using the AGENTS.md rules.
- Verify locales.test.ts, changed components, affected Playwright journeys and axe. Document whether browser responses were simulated.

## Form state and navigation

- The [client meeting dialog](../../apps/web/src/features/meetings/client/request-meeting-dialog.tsx) renders the fields. [useMeetingRequest](../../apps/web/src/features/meetings/client/use-meeting-request.ts) owns the draft, availability queries and versioned save. Keep the draft on a rejected save. On dismissal clear the mutation error and return focus to the dashboard request button. Changing the date or duration clears the selected time.
- [useAvailabilityForm](../../apps/web/src/features/meetings/availability/use-availability-form.ts) validates staff hours with the contract schema before saving. A successful save updates the availability cache and invalidates meeting queries. Leave a rejected draft open for correction.
- [usePhaseForm](../../apps/web/src/features/projects/phase-form/use-phase-form.ts) keeps one form and its pending attachments across steps. The route owns the current step. Going back preserves the draft, moving forward validates the steps being left and Enter preserves the current publication state. [useSavePhase](../../apps/web/src/features/projects/phase-form/use-save-phase.ts) handles the mutation and success navigation.

Verify the [meeting](../../apps/web/e2e/meetings.spec.ts) and [phase](../../apps/web/e2e/projects/phase-form.spec.ts) journeys on desktop and phone in English and Arabic. The dismissed-request case simulates a slot conflict. The successful request, confirmation, hours and phase saves use the local API.
