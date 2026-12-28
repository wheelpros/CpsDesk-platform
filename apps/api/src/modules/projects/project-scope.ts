import type { PhaseVisibility, ProjectBucket } from "@cpsdesk/contracts";
import { agencyMoment, agencyToday, sql, type SQL } from "@cpsdesk/db";
import type { ProjectViewer, StaffViewer } from "./project-viewer";

/*
 * The SQL side of who sees what, used by every projects query. Columns are
 * named in full ("projects"."id"): inside a subquery an unqualified name
 * would bind to the subquery's own table.
 */

/**
 * The projects a viewer may see. Clients: their company's. Staff: all of
 * them with projects.view_all; otherwise those of a client whose team they
 * are on, those they are a member of, and those they manage while they still
 * hold projects.be_manager.
 */
export function projectScope(viewer: ProjectViewer): SQL | undefined {
  if (viewer.kind === "client") {
    return sql`"projects"."client_account_id" = ${viewer.clientAccountId}`;
  }
  if (viewer.holds.has("projects.view_all")) return undefined;
  const asManager = viewer.holds.has("projects.be_manager")
    ? sql`or "projects"."manager_user_id" = ${viewer.id}`
    : sql``;
  return sql`(exists (select 1 from client_staff cs
      where cs.client_account_id = "projects"."client_account_id" and cs.user_id = ${viewer.id})
    or exists (select 1 from project_members pm
      where pm.project_id = "projects"."id" and pm.user_id = ${viewer.id})
    ${asManager})`;
}

/** The clients a staff member may put a project under: the same reach as the Clients page. */
export function clientScope(viewer: StaffViewer): SQL | undefined {
  if (viewer.holds.has("clients.view_all")) return undefined;
  return sql`exists (select 1 from client_staff cs
    where cs.client_account_id = "client_accounts"."id" and cs.user_id = ${viewer.id})`;
}

export const projectBucket = sql<ProjectBucket>`case
  when "projects"."status" = 'completed' then 'completed'
  when "projects"."start_date" > ${agencyToday} then 'upcoming'
  else 'active' end`;

/** The moment a dated phase goes out: its time, or the start of its day. */
export const phaseGoesLiveAt = agencyMoment(
  sql`"project_phases"."date"`,
  sql`"project_phases"."time"`,
);

export const phaseVisibility = sql<PhaseVisibility>`case
  when "project_phases"."status" = 'draft' then 'draft'
  when "project_phases"."date" is not null and ${phaseGoesLiveAt} > now() then 'scheduled'
  else 'published' end`;

/** A phase the client sees: published, and its date and time (if any) have come. */
export const phaseIsLive = sql<boolean>`("project_phases"."status" = 'published'
  and ("project_phases"."date" is null or ${phaseGoesLiveAt} <= now()))`;

export const isOnPhase = (userId: string) => sql<boolean>`exists (select 1 from phase_assignments pa
  where pa.phase_id = "project_phases"."id" and pa.user_id = ${userId})`;

/**
 * The phases a viewer may see in a project they can open. Clients: live ones,
 * and those sent for their approval until an approved one is edited.
 * Staff: published ones, the drafts they made or work on, and every draft with
 * tasks.see_drafts or as the acting manager. One rule for the list, a single
 * phase, the calendar and the files.
 */
export function phaseScope(viewer: ProjectViewer): SQL {
  if (viewer.kind === "client") {
    return sql`(${phaseIsLive}
      or "project_phases"."approval" in ('pending', 'approved', 'changes_requested'))`;
  }
  if (viewer.holds.has("tasks.see_drafts")) return sql`true`;
  const asManager = viewer.holds.has("projects.be_manager")
    ? sql`or "projects"."manager_user_id" = ${viewer.id}`
    : sql``;
  return sql`("project_phases"."status" = 'published'
    or "project_phases"."created_by" = ${viewer.id}
    or ${isOnPhase(viewer.id)} ${asManager})`;
}
