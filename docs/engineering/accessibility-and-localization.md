# Portal accessibility and localization review

P9 reviewed how directors and clients navigate the portal, correct mistakes and read translated content. All paths below are relative to `apps/web`. The checks used an isolated seeded API and Chromium with two agency themes. The findings are scoped to the tested pages and states. A screen reader specialist should still review the announcements and reading order.

## Findings and regression coverage

| Priority | Reproduction and impact | Correction | Evidence |
| --- | --- | --- | --- |
| High | At 320 CSS pixels the inquiry builder cut step names down to fragments. Leaving a required title blank hid the step error text on phones. | The shared step bar wraps labels, places four steps in two columns and keeps error text visible alongside the color change. Content, forms, inquiries, phases and reports share the control. | `e2e/form-steps.spec.ts` checks German, English and Arabic labels, the accessible error name and focus on the invalid field. WCAG 1.4.1, 1.4.10, 3.3.1. |
| High | The German dashboard's second task tab extended past a 320-pixel viewport. A long weekly comparison also pushed a chart across the next card. | Allow the labels to wrap, constrain each chart to one card column and align the rows. Task links have at least 24 pixels of height. | `e2e/dashboard.spec.ts` checks both counts and plot boundaries at 320 and 820 pixels. WCAG 1.4.10 and 2.5.8. |
| Medium | Moving through the whole navigation on every page took repeated Tab presses. Browser tabs only showed the agency name. | The first keyboard stop skips to the main landmark. The title identifies the translated section and agency. Signed-in record names stay out of the title. | `e2e/shell/skip-navigation.spec.ts` checks focus order and the unchanged URL. WCAG 2.4.1, 2.4.2 and 2.4.3. |
| Medium | A missing resource outside Projects could report a missing project. Loading rows consisted only of hidden skeletons. | Announce loading and offer neutral recovery instructions in each language. Project details retain their own missing-project message. The forbidden and network cases keep their existing messages. | `src/shared/ui/load-state.test.tsx` checks status and alert text in all six locales. WCAG 4.1.3. |
| Medium | Direction changes in a booking greeting could reorder guest names and punctuation. | Isolate names, agency, formatted time and zone in translated text. Allow long topics and notes to wrap. | `e2e/meetings.spec.ts` uses an Arabic and Latin guest name and the local mail service. WCAG 1.3.2. |

## Journey coverage

- **Entry and recovery.** On Forgot password, switch through the six languages with an invalid email. The input retains its value and LTR direction. Its accessible label, error description, document language, direction and title update. Escape restores menu focus. Reload preserves the last choice.
- **Navigation and lists.** Check the phone drawer, tablet rail, desktop sidebar and account controls. Inspect the dashboard, clients, projects, files, content, forms, inquiries, appointments, messages, notifications, tracking, activity reports, settings, profile and Connected Apps. The local pilot is off, so a direct visit to Connected Apps exercises unavailable content. A list's table may scroll inside its container. Check for document overflow separately.
- **Creating work.** Review new projects, posts, forms, inquiries and reports with long translations. Use the step navigation before completing a required field. Confirm that the error identifies the step, the field receives focus and the action remains available. A route visit alone does not verify a completed submission.
- **Client experience.** Check dashboard, forms, projects, content, files, messages, notifications and profile separately as a client. Verify that agency and section context remain understandable in Arabic and in a Latin-script language.

## What the local review established

The route sample covered 20 director paths and eight client paths in four configurations each. The director sample used German at 320 pixels, Arabic at 375, French at 820 and English at 1280. The client sample used Arabic at 360, Italian at 390, Spanish at 768 and English at 1280. Arabic and French used the dark theme. The other samples used the light theme.

All 112 review visits reached their expected route, document language and reading direction with no horizontal document overflow. The review repeated the dashboard and four builder paths in all four director configurations after integrating P8. The route sample does not measure every possible combination of roles, languages and device sizes.

Tracking included 17-pixel-high inline record links in sentences. A follow-up on the English and French lists measured at least 111 pixels between link centers and the nearest other visible link or button center in the main landmark. These inline links fall under the WCAG 2.5.8 inline exception. Phone rows use a full-width button.

## Localization checks

Use the existing i18next area files and locale selection. The locale suite compares keys and placeholders, checks the same 66 plural families across languages and requires each language's own plural categories. Arabic needs zero, one, two, few, many and other. The German profile, slide instructions, connected-app status and duration messages now consistently use formal address.

Names and free text use inline bidirectional isolation. Email addresses, phone numbers, URLs and identifiers retain their LTR reading order inside the surrounding layout. Check dates with the existing six-locale date tests and the meeting and agency time-zone tests. No currency formatting surface was identified in the reviewed web journeys.

## Remaining checks

1. Test with NVDA and VoiceOver, including repeated errors, loading announcements, dialog dismissal and keyboard focus around sticky controls. Automated axe checks cover selected WCAG 2.1 A and AA rules. They cannot establish WCAG 2.2 conformance.
2. On the hosted demo, verify zoom and text spacing, actual touch devices, long client names, large paginated tables, empty inboxes and connection loss. Repeat the form checks with agency-specific colors in light and dark mode.
3. Have native reviewers check terminology and plural phrasing in the six languages. Structural tests cannot establish translation quality.

The changes affect the web client only. To roll back, revert the affected commits in reverse order, keeping each translation key with its consumer. No data migration or feature flag is required.
