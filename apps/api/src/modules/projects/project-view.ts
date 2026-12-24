import type { Project, ProjectStaffMember, StaffProject } from "@cpsdesk/contracts";
import { fileUrlOf } from "./file-url";
import {
  canAddPhase,
  canAskPhaseApproval,
  canDeleteProject,
  canEditProject,
} from "./project-rules";
import type { ProjectViewer } from "./project-viewer";
import type { ProjectRecord } from "./projects.repository";

export function toMember(person: {
  id: string;
  name: string;
  role: string | null;
}): ProjectStaffMember {
  return {
    id: person.id,
    name: person.name,
    role: (person.role ?? "admin") as ProjectStaffMember["role"],
  };
}

/**
 * One project in the viewer's shape. managerLostRole says the manager on
 * record no longer acts as one, which staff are warned about.
 */
export function presentProject(
  viewer: ProjectViewer,
  record: ProjectRecord,
  managerLostRole: boolean,
): Project {
  const { project } = record;
  const base = {
    id: project.id,
    title: project.title,
    description: project.description,
    startDate: project.startDate,
    endDate: project.endDate,
    status: project.status,
    progress: project.progress,
    bucket: record.bucket,
    imageUrl: record.image ? fileUrlOf(record.image) : null,
  };
  if (viewer.kind === "client") return { ...base, view: "client" };
  const view: StaffProject = {
    ...base,
    view: "staff",
    client: { id: project.clientAccountId, name: record.clientName },
    manager:
      project.managerUserId && record.managerName
        ? { id: project.managerUserId, name: record.managerName }
        : null,
    managerLostRole,
    members: record.members.map(toMember),
    clientLocked: record.clientLocked,
    phaseCounts: {
      total: record.phaseCounts.total,
      completed: record.phaseCounts.completed,
      inProgress: record.phaseCounts.total - record.phaseCounts.completed,
    },
    estimate: record.estimate,
    can: {
      edit: canEditProject(viewer, project),
      delete: canDeleteProject(viewer, project),
      addPhase: canAddPhase(viewer, record.isMember),
      askNewPhaseApproval: canAskPhaseApproval(viewer, { createdBy: viewer.id, status: "draft" }),
    },
    version: project.version,
  };
  return view;
}
