import { describe, expect, it } from "vitest";
import type { Permission } from "@cpsdesk/permissions";
import {
  canAddPhase,
  canAskPhaseApproval,
  canEditNotes,
  canDeleteProject,
  canEditPhase,
  canEditProject,
  canSeePhase,
  isActingManager,
  phaseInputLock,
} from "../../../../src/modules/projects/project-rules";
import type { StaffViewer } from "../../../../src/modules/projects/project-viewer";

const viewer = (...holds: Permission[]): StaffViewer => ({
  kind: "staff",
  id: "me",
  holds: new Set(["pages.projects", ...holds]),
});
const project = (createdBy: string | null, managerUserId: string | null = null) => ({
  createdBy,
  managerUserId,
});

describe("project rules", () => {
  it("count a manager only while they hold projects.be_manager (W-09)", () => {
    expect(isActingManager(viewer("projects.be_manager"), project(null, "me"))).toBe(true);
    expect(isActingManager(viewer(), project(null, "me"))).toBe(false);
    expect(canEditProject(viewer(), project(null, "me"))).toBe(false);
  });

  it("let the creator, the acting manager or manage_any edit", () => {
    expect(canEditProject(viewer(), project("me"))).toBe(true);
    expect(canEditProject(viewer("projects.be_manager"), project("x", "me"))).toBe(true);
    expect(canEditProject(viewer("projects.manage_any"), project("x"))).toBe(true);
    expect(canEditProject(viewer("projects.be_manager"), project("x", "y"))).toBe(false);
  });

  it("let the creator or delete_any delete, but not the manager", () => {
    expect(canDeleteProject(viewer(), project("me"))).toBe(true);
    expect(canDeleteProject(viewer("projects.delete_any"), project("x"))).toBe(true);
    expect(canDeleteProject(viewer("projects.be_manager"), project("x", "me"))).toBe(false);
  });

  it("let members or tasks.write add phases, and the author or edit_any change them", () => {
    expect(canAddPhase(viewer(), true)).toBe(true);
    expect(canAddPhase(viewer("tasks.write"), false)).toBe(true);
    expect(canAddPhase(viewer(), false)).toBe(false);
    expect(canEditPhase(viewer(), { createdBy: "me", status: "draft" })).toBe(true);
    expect(canEditPhase(viewer("tasks.edit_any"), { createdBy: "x", status: "draft" })).toBe(true);
    expect(canEditPhase(viewer("tasks.write"), { createdBy: "x", status: "draft" })).toBe(false);
  });

  it("need tasks.ask_approval to ask for a phase's approval, as well as the right to edit it", () => {
    const own = { createdBy: "me", status: "draft" as const };
    const theirs = { ...own, createdBy: "x" };
    const everythingElse = viewer("tasks.edit_any", "projects.manage_any", "projects.be_manager");
    expect(canAskPhaseApproval(viewer(), own)).toBe(false);
    expect(canAskPhaseApproval(everythingElse, own)).toBe(false);
    expect(canAskPhaseApproval(viewer("tasks.ask_approval"), theirs)).toBe(false);
    expect(canAskPhaseApproval(viewer("tasks.ask_approval"), own)).toBe(true);
    expect(canAskPhaseApproval(viewer("tasks.ask_approval", "tasks.edit_any"), theirs)).toBe(true);
  });

  it("show drafts to their author, the people on them, see_drafts and the acting manager only (W-13)", () => {
    const draft = { createdBy: "x", status: "draft" as const, isOnPhase: false };
    expect(canSeePhase(viewer(), project("x"), { ...draft, status: "published" })).toBe(true);
    expect(canSeePhase(viewer(), project("x"), { ...draft, createdBy: "me" })).toBe(true);
    expect(canSeePhase(viewer(), project("x"), { ...draft, isOnPhase: true })).toBe(true);
    expect(canSeePhase(viewer(), project("x"), draft)).toBe(false);
    expect(canSeePhase(viewer("tasks.see_drafts"), project("x"), draft)).toBe(true);
    expect(canSeePhase(viewer("projects.be_manager"), project("x", "me"), draft)).toBe(true);
    expect(canSeePhase(viewer(), project("x", "me"), draft)).toBe(false);
  });

  it("lock teammates' inputs during the client's review and once live, not while scheduled", () => {
    expect(phaseInputLock({ approval: "pending", isLive: false })).toBe("review");
    expect(phaseInputLock({ approval: "pending", isLive: true })).toBe("review");
    expect(phaseInputLock({ approval: null, isLive: true })).toBe("published");
    expect(phaseInputLock({ approval: "approved", isLive: true })).toBe("published");
    expect(phaseInputLock({ approval: null, isLive: false })).toBeNull();
    expect(phaseInputLock({ approval: "changes_requested", isLive: true })).toBeNull();
  });

  it("let the creator and staff who may add or edit phases change the notes", () => {
    const phase = { createdBy: "someone", status: "published" as const };
    expect(canEditNotes(viewer(), phase)).toBe(false);
    expect(canEditNotes(viewer("tasks.write"), phase)).toBe(true);
    expect(canEditNotes(viewer("tasks.edit_any"), phase)).toBe(true);
    expect(canEditNotes(viewer(), { ...phase, createdBy: "me" })).toBe(true);
  });
});
