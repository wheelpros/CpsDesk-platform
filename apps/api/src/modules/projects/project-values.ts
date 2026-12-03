import type { CreateProject, UpdateProject } from "@cpsdesk/contracts";
import type { ProjectValues } from "./project-writes.repository";

export const uniqueIds = (ids: readonly string[]) => [...new Set(ids)];

/** What a create or update stores, in the table's names. */
export function projectValuesOf(input: CreateProject | UpdateProject): ProjectValues {
  return {
    clientAccountId: input.clientId,
    title: input.title,
    description: input.description,
    startDate: input.startDate,
    endDate: input.endDate,
    status: input.status,
    progress: input.progress,
    managerUserId: input.managerId,
  };
}
