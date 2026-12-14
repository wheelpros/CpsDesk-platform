---
name: cpsdesk-i18n
description: "Add localized content including Arabic bidirectional layouts."
---

# Add localized content including Arabic bidirectional layouts

Start at the repository root. Read [project instructions](../../../AGENTS.md) and the [relevant engineering guide](../../../docs/engineering/frontend-standards.md). Stay within the requested scope and preserve unrelated edits.

1. Locate the matching area in apps/web/src/locales and all six locale indexes. Check server-generated mail, push and export copy too.
2. Preserve interpolation tokens and plural forms. Use logical CSS, inline isolation for identifiers and bdi for names. Use the established field direction rules.
3. Run the locales.test.ts suite and inspect English and Arabic with mixed-direction content. Verify dates and counts in the agency time zone.

Include affected paths and checks in the result. Keep proposed work distinct from verified results.
