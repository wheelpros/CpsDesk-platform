# Review checklist

Apply relevant checks to the changed behavior. Mark unavailable evidence explicitly.

- [ ] The patch solves the requested problem. Unrelated cleanup is separate.
- [ ] Every new file has a clear owner, a meaningful name and a stable import direction. No artificial split or unused wrapper.
- [ ] Shared contracts and public responses remain compatible. No new lint suppression or unsafe cast conceals a missing case.
- [ ] Permissions, agency boundaries, transaction integrity, consent, revocation and audit still hold for denied and concurrent actions.
- [ ] Queries and caches remain bounded. Errors reveal no credentials or private records.
- [ ] Changed UI covers all six locales, English and Arabic browser journeys, phone, desktop and accessible controls where applicable.
- [ ] Characterization, regression and recovery cases cover the change. External checks are clearly identified.
- [ ] Review affected tests, typechecks, builds, formatting and lint. Compare full CI expectations including Knip, generated migrations, dependency advisory, secret and image checks before release.
- [ ] Document any behavior change, migration, feature flag, rollback and open risk. Separate approval is required for push, merge, deployment and remote infrastructure.

## Review report

Lead with confirmed findings in severity order. Include file and line, triggering condition, effect, correction and a regression case. List unverified assumptions separately. If no defect is found, state what was checked and where uncertainty remains.
