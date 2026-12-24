import type { StaffViewer } from "./project-viewer";

/*
 * Who may do what to a project or a phase, as the original portal decided it
 * (canManageProject, canWriteTask, canEditTask), with the audit's fixes:
 * being a project's manager only counts while the person still holds
 * projects.be_manager.
 */

export interface ProjectOwnership {
  createdBy: string | null;
  managerUserId: string | null;
}

export interface PhaseAuthorship {
  createdBy: string | null;
  status: "draft" | "published";
}

/** The project's manager, while they may still be one. */
export function isActingManager(viewer: StaffViewer, project: ProjectOwnership): boolean {
  return project.managerUserId === viewer.id && viewer.holds.has("projects.be_manager");
}

export function canEditProject(viewer: StaffViewer, project: ProjectOwnership): boolean {
  return (
    viewer.holds.has("projects.manage_any") ||
    project.createdBy === viewer.id ||
    isActingManager(viewer, project)
  );
}

export function canDeleteProject(viewer: StaffViewer, project: ProjectOwnership): boolean {
  return viewer.holds.has("projects.delete_any") || project.createdBy === viewer.id;
}

export function canAddPhase(viewer: StaffViewer, isMember: boolean): boolean {
  return viewer.holds.has("tasks.write") || isMember;
}

export function canEditPhase(viewer: StaffViewer, phase: PhaseAuthorship): boolean {
  return viewer.holds.has("tasks.edit_any") || phase.createdBy === viewer.id;
}

/** Asking the client to approve a phase, and taking that back: tasks.ask_approval, on a phase one may edit. */
export function canAskPhaseApproval(viewer: StaffViewer, phase: PhaseAuthorship): boolean {
  return viewer.holds.has("tasks.ask_approval") && canEditPhase(viewer, phase);
}

/**
 * The phase's notes: the Director (who holds everything), whoever made the
 * phase, and staff who may add or edit phases.
 */
export function canEditNotes(viewer: StaffViewer, phase: PhaseAuthorship): boolean {
  return (
    viewer.holds.has("tasks.write") ||
    viewer.holds.has("tasks.edit_any") ||
    phase.createdBy === viewer.id
  );
}

/** Drafts: all of them with tasks.see_drafts or as the acting manager, otherwise only one's own. */
export function seesEveryDraft(viewer: StaffViewer, project: ProjectOwnership): boolean {
  return viewer.holds.has("tasks.see_drafts") || isActingManager(viewer, project);
}

export function canSeePhase(
  viewer: StaffViewer,
  project: ProjectOwnership,
  phase: PhaseAuthorship,
): boolean {
  return (
    phase.status === "published" || phase.createdBy === viewer.id || seesEveryDraft(viewer, project)
  );
}
