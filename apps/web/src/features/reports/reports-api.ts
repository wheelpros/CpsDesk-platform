import {
  activityReportSchema,
  createdReportSchema,
  myReportsPageSchema,
  reportOptionsSchema,
  reportTemplatesSchema,
  requestedReportsSchema,
  teamReportsPageSchema,
  unfinishedActivitiesSchema,
  type ActivityWork,
  type ChangeReviewers,
  type CreateOwnReportInput,
  type CreateReportTemplate,
  type EndOfDay,
  type PlannedActivity,
  type RequestReportsInput,
  type ReviewReport,
  type TeamReportsQuery,
  type UpdateOwnReportInput,
  type UpdatePlanInput,
  type UpdateReportTemplate,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";

const nothing = z.null();
const ROOT = "/activity-reports";
const report = (id: string) => `${ROOT}/${encodeURIComponent(id)}`;
const activity = (id: string, activityId: string) =>
  `${report(id)}/activities/${encodeURIComponent(activityId)}`;
const template = (id: string) => `${ROOT}/templates/${encodeURIComponent(id)}`;

const formWith = (file: File) => {
  const body = new FormData();
  body.append("file", file);
  return body;
};

/** Activity reports. Every change to an open report answers with the report as it now stands. */
export const reportsApi = {
  mine: (page: number) => request(myReportsPageSchema, withParams(`${ROOT}/mine`, { page })),
  team: (query: TeamReportsQuery) =>
    request(teamReportsPageSchema, withParams(`${ROOT}/team`, { ...query })),
  options: () => request(reportOptionsSchema, `${ROOT}/options`),
  unfinished: () => request(unfinishedActivitiesSchema, `${ROOT}/unfinished`),
  get: (id: string) => request(activityReportSchema, report(id)),

  createOwn: (input: CreateOwnReportInput) =>
    request(createdReportSchema, ROOT, send("POST", input)),
  updateOwn: (id: string, input: UpdateOwnReportInput) =>
    request(activityReportSchema, report(id), send("PUT", input)),
  requestFrom: (input: RequestReportsInput) =>
    request(requestedReportsSchema, `${ROOT}/requests`, send("POST", input)),
  updatePlan: (id: string, input: UpdatePlanInput) =>
    request(activityReportSchema, `${report(id)}/plan`, send("PUT", input)),
  withdraw: (id: string) => request(nothing, report(id), send("DELETE")),

  saveWork: (id: string, activityId: string, work: ActivityWork) =>
    request(activityReportSchema, activity(id, activityId), send("PUT", work)),
  addActivity: (id: string, input: PlannedActivity) =>
    request(activityReportSchema, `${report(id)}/activities`, send("POST", input)),
  removeActivity: (id: string, activityId: string) =>
    request(activityReportSchema, activity(id, activityId), send("DELETE")),
  saveEndOfDay: (id: string, day: EndOfDay) =>
    request(activityReportSchema, `${report(id)}/end-of-day`, send("PUT", day)),
  send: (id: string) => request(activityReportSchema, `${report(id)}/send`, send("POST")),

  addFile: (id: string, file: File) =>
    request(activityReportSchema, `${report(id)}/files`, { method: "POST", body: formWith(file) }),
  removeFile: (id: string, fileId: string) =>
    request(
      activityReportSchema,
      `${report(id)}/files/${encodeURIComponent(fileId)}`,
      send("DELETE"),
    ),

  review: (id: string, input: ReviewReport) =>
    request(activityReportSchema, `${report(id)}/review`, send("POST", input)),
  reopen: (id: string) => request(activityReportSchema, `${report(id)}/reopen`, send("POST")),
  changeReviewers: (id: string, input: ChangeReviewers) =>
    request(activityReportSchema, `${report(id)}/reviewers`, send("PUT", input)),

  templates: () => request(reportTemplatesSchema, `${ROOT}/templates`),
  createTemplate: (input: CreateReportTemplate) =>
    request(createdReportSchema, `${ROOT}/templates`, send("POST", input)),
  updateTemplate: (id: string, input: UpdateReportTemplate) =>
    request(nothing, template(id), send("PUT", input)),
  deleteTemplate: (id: string) => request(nothing, template(id), send("DELETE")),
};
