import { describe, expect, it } from "vitest";
import type { Permission } from "@cpsdesk/permissions";
import {
  canAddPhase,
  canEditNotes,
  canDeleteProject,
  canEditPhase,
  canEditProject,
  canSeePhase,
  isActingManager,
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

  it("show drafts to their author, see_drafts and the acting manager only (W-13)", () => {
    const draft = { createdBy: "x", status: "draft" as const };
    expect(canSeePhase(viewer(), project("x"), { ...draft, status: "published" })).toBe(true);
    expect(canSeePhase(viewer(), project("x"), { ...draft, createdBy: "me" })).toBe(true);
    expect(canSeePhase(viewer(), project("x"), draft)).toBe(false);
    expect(canSeePhase(viewer("tasks.see_drafts"), project("x"), draft)).toBe(true);
    expect(canSeePhase(viewer("projects.be_manager"), project("x", "me"), draft)).toBe(true);
    expect(canSeePhase(viewer(), project("x", "me"), draft)).toBe(false);
  });

  it("let the creator and staff who may add or edit phases change the notes", () => {
    const phase = { createdBy: "someone", status: "published" as const };
    expect(canEditNotes(viewer(), phase)).toBe(false);
    expect(canEditNotes(viewer("tasks.write"), phase)).toBe(true);
    expect(canEditNotes(viewer("tasks.edit_any"), phase)).toBe(true);
    expect(canEditNotes(viewer(), { ...phase, createdBy: "me" })).toBe(true);
  });
});
