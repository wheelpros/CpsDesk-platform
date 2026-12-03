import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { projectsApi, type PhaseListQuery, type ProjectListQuery } from "./projects-api";

/** Every projects query starts with this key, so one invalidation refreshes them all. */
export const PROJECTS = ["projects"] as const;

export const staffProjectPageQuery = (query: ProjectListQuery) =>
  queryOptions({
    queryKey: [...PROJECTS, "staff-page", query],
    queryFn: () => projectsApi.staffPage(query),
    placeholderData: keepPreviousData,
  });

export const clientProjectPageQuery = (query: Omit<ProjectListQuery, "client" | "status">) =>
  queryOptions({
    queryKey: [...PROJECTS, "client-page", query],
    queryFn: () => projectsApi.clientPage(query),
    placeholderData: keepPreviousData,
  });

export const projectFormOptionsQuery = queryOptions({
  queryKey: [...PROJECTS, "form-options"],
  queryFn: projectsApi.formOptions,
});

export const projectQuery = (id: string) =>
  queryOptions({ queryKey: [...PROJECTS, "project", id], queryFn: () => projectsApi.get(id) });

export const staffPhasePageQuery = (projectId: string, query: PhaseListQuery) =>
  queryOptions({
    queryKey: [...PROJECTS, "staff-phases", projectId, query],
    queryFn: () => projectsApi.staffPhases(projectId, query),
    placeholderData: keepPreviousData,
  });

export const clientPhasePageQuery = (projectId: string, query: PhaseListQuery) =>
  queryOptions({
    queryKey: [...PROJECTS, "client-phases", projectId, query],
    queryFn: () => projectsApi.clientPhases(projectId, query),
    placeholderData: keepPreviousData,
  });

export const phaseQuery = (projectId: string, phaseId: string) =>
  queryOptions({
    queryKey: [...PROJECTS, "phase", projectId, phaseId],
    queryFn: () => projectsApi.phase(projectId, phaseId),
  });

export const teamOptionsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...PROJECTS, "team-options", projectId],
    queryFn: () => projectsApi.teamOptions(projectId),
  });

export const clientScheduleQuery = (clientId: string, month: string) =>
  queryOptions({
    queryKey: [...PROJECTS, "client-schedule", clientId, month],
    queryFn: () => projectsApi.clientSchedule(clientId, month),
    placeholderData: keepPreviousData,
  });
