/*
 * The schema. Policies apply to every role (with FORCE, the owner too), so
 * seeds and migrations obey them as well. Rules every agency-owned table follows (checked by
 * test/rls.test.ts, so a new table can't skip them):
 *   - agency_id uuid NOT NULL, a foreign key to agencies, and an index
 *   - row-level security on and forced, with the tenantIsolation policy
 *   - UNIQUE (agency_id, id), so child tables can reference (agency_id, id)
 *     and a row can never point at another agency's row
 */
export { agencyToday, currentAgency } from "./tenancy";
export * from "./agencies";
export * from "./people";
export * from "./clients";
export * from "./permissions";
export * from "./audit";
export * from "./sign-in";
export * from "./media";
export * from "./projects";
export * from "./files";
export * from "./meetings";
export * from "./library";
export * from "./forms";
export * from "./form-answers";
export * from "./content";
export * from "./messages";
export * from "./message-settings";
export * from "./push";
