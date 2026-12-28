/* What the dashboard shows: the staff member's own work, the team's, and a client's calendar. */
import { z } from "zod";
import { estimateFields } from "../shared/estimates";
import { postInputSchema } from "../content/inputs";
import { phaseInputSchema } from "../phases/inputs";
import { assignmentStatusSchema } from "../phases/replies";
import { reportStageSchema } from "../reports/replies";

const statusCountsSchema = z.object({
  todo: z.number().int().nonnegative(),
  in_progress: z.number().int().nonnegative(),
  done: z.number().int().nonnegative(),
});
export type StatusCounts = z.infer<typeof statusCountsSchema>;

const weeklySchema = z.array(z.number().int().nonnegative());

/**
 * Eight weekly points, oldest first: the end of each of the last seven weeks
 * (Monday to Sunday), then now. Done counts what was finished during each week.
 */
export const workTrendSchema = z.object({
  /** Each point's day: the week's Sunday, and today for the last. */
  weeks: z.array(z.iso.date()),
  open: weeklySchema,
  inProgress: weeklySchema,
  done: weeklySchema,
  overdue: weeklySchema,
});
export type WorkTrend = z.infer<typeof workTrendSchema>;

const trendFields = {
  trend: workTrendSchema,
  doneThisWeek: z.number().int().nonnegative(),
  doneLastWeek: z.number().int().nonnegative(),
};

export const MY_TASK_TYPES = ["phase", "content", "inquiry", "report"] as const;
export type MyTaskType = (typeof MY_TASK_TYPES)[number];

const taskFields = {
  title: z.string(),
  /** The due date, or the day the work is for when it has none. */
  dueDate: z.iso.date().nullable(),
  myStatus: assignmentStatusSchema,
  overdue: z.boolean(),
};

/** What was given to people to fill in and is still empty; nothing while their inputs are locked. */
const missingPhaseInputs = z.array(phaseInputSchema);
const missingPostInputs = z.array(postInputSchema);

/** A phase the signed-in person is on, with their own progress. */
const myPhaseTaskSchema = z.object({
  type: z.literal("phase"),
  phaseId: z.uuid(),
  projectId: z.uuid(),
  projectTitle: z.string(),
  clientName: z.string(),
  missing: missingPhaseInputs,
  ...estimateFields,
  ...taskFields,
});

/** A post the person is a teammate on, with their own progress. */
const myContentTaskSchema = z.object({
  type: z.literal("content"),
  postId: z.uuid(),
  /** Null for a public post. */
  clientName: z.string().nullable(),
  missing: missingPostInputs,
  ...estimateFields,
  ...taskFields,
});

/**
 * A new lead on an inquiry the person owns, waiting for a first call. Its
 * title is the lead's name; it is always to do, and leaves once followed up.
 */
const myLeadTaskSchema = z.object({
  type: z.literal("inquiry"),
  leadId: z.uuid(),
  inquiryId: z.uuid(),
  inquiryTitle: z.string(),
  ...taskFields,
});

const reportTaskFields = {
  type: z.literal("report"),
  reportId: z.uuid(),
  /** Null once the author's account is deleted. */
  authorName: z.string().nullable(),
  stage: reportStageSchema,
};

/** An activity report that needs the person: theirs to fill in or fix, or one to review. */
const myReportTaskSchema = z.object({ ...reportTaskFields, ...taskFields });

export const myWorkItemSchema = z.discriminatedUnion("type", [
  myPhaseTaskSchema,
  myContentTaskSchema,
  myLeadTaskSchema,
  myReportTaskSchema,
]);
export type MyWorkItem = z.infer<typeof myWorkItemSchema>;

export const myWorkSchema = z.object({
  items: z.array(myWorkItemSchema),
  counts: statusCountsSchema,
  overdue: z.number().int().nonnegative(),
  /** How many projects the person is on through these phases. */
  projects: z.number().int().nonnegative(),
  ...trendFields,
});
export type MyWork = z.infer<typeof myWorkSchema>;

export const teamPersonSchema = z.object({
  userId: z.uuid(),
  name: z.string(),
  photoUrl: z.string().nullable(),
  status: assignmentStatusSchema,
});
export type TeamPerson = z.infer<typeof teamPersonSchema>;

const teamTaskFields = {
  title: z.string(),
  dueDate: z.iso.date().nullable(),
  status: assignmentStatusSchema,
  overdue: z.boolean(),
  people: z.array(teamPersonSchema),
};

/** A phase across the agency: where it stands and who is on it. */
const teamPhaseTaskSchema = z.object({
  type: z.literal("phase"),
  phaseId: z.uuid(),
  projectId: z.uuid(),
  projectTitle: z.string(),
  clientName: z.string(),
  missing: missingPhaseInputs,
  ...teamTaskFields,
});

/** A post with people on it, standing where their parts stand together. */
const teamContentTaskSchema = z.object({
  type: z.literal("content"),
  postId: z.uuid(),
  /** Null for a public post. */
  clientName: z.string().nullable(),
  missing: missingPostInputs,
  ...teamTaskFields,
});

/** A new lead waiting for a first call; its one person is the inquiry's owner. */
const teamLeadTaskSchema = z.object({
  type: z.literal("inquiry"),
  leadId: z.uuid(),
  inquiryId: z.uuid(),
  inquiryTitle: z.string(),
  ...teamTaskFields,
});

/** A report that is late or waiting for review; its people are whoever it waits for. */
const teamReportTaskSchema = z.object({ ...reportTaskFields, ...teamTaskFields });

export const teamWorkItemSchema = z.discriminatedUnion("type", [
  teamPhaseTaskSchema,
  teamContentTaskSchema,
  teamLeadTaskSchema,
  teamReportTaskSchema,
]);
export type TeamWorkItem = z.infer<typeof teamWorkItemSchema>;

/** Someone on at least one task, for the person filter. */
export const teamMemberSchema = z.object({
  userId: z.uuid(),
  name: z.string(),
  role: z.string().nullable(),
});
export type TeamMember = z.infer<typeof teamMemberSchema>;

export const teamWorkSchema = z.object({
  items: z.array(teamWorkItemSchema),
  counts: statusCountsSchema.extend({ overdue: z.number().int().nonnegative() }),
  /** How many projects the viewer can see. */
  projects: z.number().int().nonnegative(),
  people: z.array(teamMemberSchema),
  ...trendFields,
});
export type TeamWork = z.infer<typeof teamWorkSchema>;

/** A live project update on the client's calendar. */
export const calendarItemSchema = z.object({
  phaseId: z.uuid(),
  projectId: z.uuid(),
  projectTitle: z.string(),
  title: z.string(),
  date: z.iso.date(),
  time: z.string().nullable(),
  isComplete: z.boolean(),
});
export type CalendarItem = z.infer<typeof calendarItemSchema>;

export const clientCalendarSchema = z.object({ items: z.array(calendarItemSchema) });
export type ClientCalendar = z.infer<typeof clientCalendarSchema>;
