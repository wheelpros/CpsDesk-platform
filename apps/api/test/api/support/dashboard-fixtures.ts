/* Projects and phases made through the API, for the dashboard tests. */
import type { PhaseInput } from "@cpsdesk/contracts";
import { projectBody, type ProjectFixtures } from "./project-fixtures";

export interface PhaseSpec {
  title: string;
  date?: string | null;
  dueDate?: string | null;
  publishNow?: boolean;
  time?: string | null;
  teammates?: string[];
  /** What every teammate fills in. */
  inputs?: PhaseInput[];
}

/** A Northwind project the given people are members of; returns its id. */
export async function makeProject(
  f: ProjectFixtures,
  cookie: string,
  title: string,
  memberIds: string[] = [],
  clientId = f.northwind,
): Promise<string> {
  const res = await f.call(
    cookie,
    "POST",
    "/api/projects",
    projectBody(clientId, { title, memberIds }),
  );
  return res.json().id;
}

export async function makePhase(
  f: ProjectFixtures,
  cookie: string,
  projectId: string,
  spec: PhaseSpec,
): Promise<string> {
  const res = await f.call(cookie, "POST", `/api/projects/${projectId}/phases`, {
    title: spec.title,
    link: null,
    description: "",
    date: spec.date ?? null,
    time: spec.time ?? null,
    dueDate: spec.dueDate ?? null,
    priority: "medium",
    notes: null,
    publishNow: spec.publishNow ?? true,
    teammates: (spec.teammates ?? []).map((userId) => ({ userId, inputs: spec.inputs })),
  });
  if (res.statusCode !== 201) throw new Error(`phase not made: ${res.body}`);
  return res.json().id;
}

export function setMyStatus(
  f: ProjectFixtures,
  cookie: string,
  projectId: string,
  phaseId: string,
  status: "todo" | "in_progress" | "done",
) {
  return f.call(cookie, "PUT", `/api/projects/${projectId}/phases/${phaseId}/my-status`, {
    status,
  });
}
