import { z } from "zod";
import { readPageOf } from "../mcp/paging";
import { searchInput } from "../mcp/staff";
import { REPORT_STATUS_FILTERS } from "./limits";
import {
  reportRowSchema,
  reportPersonSchema,
  reportActivitySchema,
  activityReportSchema,
} from "./replies";
const person = reportPersonSchema.pick({ id: true, name: true, role: true });
const row = reportRowSchema
  .pick({ id: true, title: true, dueDate: true, stage: true, overdue: true, progress: true })
  .extend({ author: person });
export const reportsOutput = readPageOf(row);
export const reportTeamInput = searchInput.extend({
  status: z.enum(REPORT_STATUS_FILTERS).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});
export const reportOutput = row.extend({
  activities: readPageOf(
    reportActivitySchema.pick({
      id: true,
      title: true,
      details: true,
      status: true,
      outcome: true,
      verdict: true,
    }),
  ),
  endOfDay: activityReportSchema.shape.endOfDay,
});
export const reviewersOutput = readPageOf(person);
