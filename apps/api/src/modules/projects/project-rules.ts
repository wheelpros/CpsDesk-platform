import type { ApprovalState, InputLock } from "@cpsdesk/contracts";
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

/** Editing the whole phase. Everyone else on it changes only the inputs they were given (see phaseInputLock). */
export function canEditPhase(viewer: StaffViewer, phase: PhaseAuthorship): boolean {
  return viewer.holds.has("tasks.edit_any") || phase.createdBy === viewer.id;
}

/**
 * Teammates' inputs close while the client reviews the phase and once it is
 * live, and open again when the client asks for changes. A phase that is only
 * scheduled is still being worked on.
 */
export function phaseInputLock(phase: {
  approval: ApprovalState | null;
  isLive: boolean;
}): InputLock | null {
  if (phase.approval === "pending") return "review";
  if (phase.approval === "changes_requested") return null;
  return phase.isLive ? "published" : null;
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

/** Every draft with tasks.see_drafts or as the acting manager, otherwise one's own and those one works on. */
export function seesEveryDraft(viewer: StaffViewer, project: ProjectOwnership): boolean {
  return viewer.holds.has("tasks.see_drafts") || isActingManager(viewer, project);
}

export function canSeePhase(
  viewer: StaffViewer,
  project: ProjectOwnership,
  phase: PhaseAuthorship & { isOnPhase: boolean },
): boolean {
  return (
    phase.status === "published" ||
    phase.createdBy === viewer.id ||
    phase.isOnPhase ||
    seesEveryDraft(viewer, project)
  );
}
