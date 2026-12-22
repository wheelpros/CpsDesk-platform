import {
  clientPhasePageSchema,
  clientProjectPageSchema,
  clientScheduleSchema,
  createdPhaseSchema,
  createdProjectSchema,
  phaseSchema,
  phaseTeamOptionsSchema,
  projectFormOptionsSchema,
  projectSchema,
  staffPhasePageSchema,
  staffProjectPageSchema,
  type AnswerApproval,
  type AskApproval,
  type AssignmentStatus,
  type ClientPhasePage,
  type ClientProjectPage,
  type ClientSchedule,
  type CreatePhaseInput,
  type CreateProjectInput,
  type CreatedPhase,
  type CreatedProject,
  type Phase,
  type PhaseFileKind,
  type PhaseTeamOptions,
  type Project,
  type ProjectBucket,
  type ProjectFormOptions,
  type StaffPhasePage,
  type StaffProjectPage,
  type UpdatePhaseInput,
  type UpdateProjectInput,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";

export interface ProjectListQuery {
  page: number;
  q: string;
  client: string | null;
  status: ProjectBucket | null;
}

export interface PhaseListQuery {
  page: number;
  day: string | null;
  month: string;
}

const nothing = z.null();

const formWith = (file: File) => {
  const body = new FormData();
  body.append("file", file);
  return body;
};

const project = (id: string) => `/projects/${encodeURIComponent(id)}`;
const phase = (projectId: string, phaseId: string) =>
  `${project(projectId)}/phases/${encodeURIComponent(phaseId)}`;

/** Projects and phases. Staff and clients call the same routes and get their own shape back. */
export const projectsApi = {
  staffPage: (query: ProjectListQuery): Promise<StaffProjectPage> =>
    request(staffProjectPageSchema, withParams("/projects", { ...query, q: query.q.trim() })),
  clientPage: (query: Omit<ProjectListQuery, "client" | "status">): Promise<ClientProjectPage> =>
    request(clientProjectPageSchema, withParams("/projects", { ...query, q: query.q.trim() })),
  formOptions: (): Promise<ProjectFormOptions> =>
    request(projectFormOptionsSchema, "/projects/form-options"),
  get: (id: string): Promise<Project> => request(projectSchema, project(id)),
  create: (input: CreateProjectInput): Promise<CreatedProject> =>
    request(createdProjectSchema, "/projects", send("POST", input)),
  update: (id: string, input: UpdateProjectInput): Promise<Project> =>
    request(projectSchema, project(id), send("PATCH", input)),
  delete: (id: string) => request(nothing, project(id), send("DELETE", { confirm: "DELETE" })),
  setImage: (id: string, file: File): Promise<Project> =>
    request(projectSchema, `${project(id)}/image`, { method: "PUT", body: formWith(file) }),
  removeImage: (id: string): Promise<Project> =>
    request(projectSchema, `${project(id)}/image`, send("DELETE")),

  staffPhases: (projectId: string, query: PhaseListQuery): Promise<StaffPhasePage> =>
    request(staffPhasePageSchema, withParams(`${project(projectId)}/phases`, { ...query })),
  clientPhases: (projectId: string, query: PhaseListQuery): Promise<ClientPhasePage> =>
    request(clientPhasePageSchema, withParams(`${project(projectId)}/phases`, { ...query })),
  phase: (projectId: string, phaseId: string): Promise<Phase> =>
    request(phaseSchema, phase(projectId, phaseId)),
  teamOptions: (projectId: string): Promise<PhaseTeamOptions> =>
    request(phaseTeamOptionsSchema, `${project(projectId)}/phases/team-options`),
  createPhase: (projectId: string, input: CreatePhaseInput): Promise<CreatedPhase> =>
    request(createdPhaseSchema, `${project(projectId)}/phases`, send("POST", input)),
  updatePhase: (projectId: string, phaseId: string, input: UpdatePhaseInput): Promise<Phase> =>
    request(phaseSchema, phase(projectId, phaseId), send("PATCH", input)),
  deletePhase: (projectId: string, phaseId: string) =>
    request(nothing, phase(projectId, phaseId), send("DELETE", { confirm: "DELETE" })),
  setMyStatus: (
    projectId: string,
    phaseId: string,
    status: AssignmentStatus,
    estimateMinutes?: number,
  ): Promise<Phase> =>
    request(
      phaseSchema,
      `${phase(projectId, phaseId)}/my-status`,
      send("PUT", { status, estimateMinutes }),
    ),
  setMyEstimate: (projectId: string, phaseId: string, estimateMinutes: number): Promise<Phase> =>
    request(
      phaseSchema,
      `${phase(projectId, phaseId)}/my-estimate`,
      send("PUT", { estimateMinutes }),
    ),
  setMyNote: (projectId: string, phaseId: string, workNote: string): Promise<Phase> =>
    request(phaseSchema, `${phase(projectId, phaseId)}/my-note`, send("PUT", { workNote })),
  askApproval: (projectId: string, phaseId: string, ask: AskApproval): Promise<Phase> =>
    request(phaseSchema, `${phase(projectId, phaseId)}/approval`, send("POST", ask)),
  withdrawApproval: (projectId: string, phaseId: string): Promise<Phase> =>
    request(phaseSchema, `${phase(projectId, phaseId)}/approval`, send("DELETE")),
  answer: (projectId: string, phaseId: string, answer: AnswerApproval): Promise<Phase> =>
    request(phaseSchema, `${phase(projectId, phaseId)}/approval/answer`, send("POST", answer)),
  addFile: (projectId: string, phaseId: string, kind: PhaseFileKind, file: File): Promise<Phase> =>
    request(phaseSchema, `${phase(projectId, phaseId)}/files?kind=${kind}`, {
      method: "POST",
      body: formWith(file),
    }),
  removeFile: (projectId: string, phaseId: string, fileId: string): Promise<Phase> =>
    request(phaseSchema, `${phase(projectId, phaseId)}/files/${fileId}`, send("DELETE")),
  setCover: (projectId: string, phaseId: string, file: File): Promise<Phase> =>
    request(phaseSchema, `${phase(projectId, phaseId)}/cover`, {
      method: "PUT",
      body: formWith(file),
    }),
  removeCover: (projectId: string, phaseId: string): Promise<Phase> =>
    request(phaseSchema, `${phase(projectId, phaseId)}/cover`, send("DELETE")),

  clientSchedule: (clientId: string, month: string): Promise<ClientSchedule> =>
    request(
      clientScheduleSchema,
      `/clients/${encodeURIComponent(clientId)}/schedule?month=${month}`,
    ),
};
