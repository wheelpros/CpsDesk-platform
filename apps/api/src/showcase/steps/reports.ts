import { showcaseCopy } from "@cpsdesk/db";
import type { Visitor } from "../showcase-api";
import { staffEmail, type ShowcaseContext } from "../showcase-context";
import { daysFromToday } from "./notes";

const { reports: r } = showcaseCopy;
const AT = "/api/activity-reports";

interface OpenedReport {
  author: { id: string };
  activities: { id: string }[];
  version: number;
}

const done = (title: string, outcome: string) => ({
  title,
  details: null,
  status: "done",
  outcome,
});

const answers = (overrides: Record<string, string | null> = {}) => ({
  outstanding: null,
  priorities: null,
  challenges: null,
  challengePriority: null,
  ...overrides,
});

/**
 * One report at each stage: Sara's reviewed, Omar's sent back for a change,
 * and the Director's weekly request, which Sara has started and Omar hasn't.
 */
export async function seedReports(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  const reviewerIds = [await ctx.userId(staffEmail("director"))];
  const sara = await ctx.as(staffEmail("account_manager"));
  const omar = await ctx.as(staffEmail("super_admin"));

  const saras = await sendOwn(sara, {
    title: r.saraTitle.ar,
    reviewerIds,
    activities: [
      done(r.sendDrafts.ar, r.sendDraftsOutcome.ar),
      done(r.lumenReport.ar, r.lumenReportOutcome.ar),
    ],
    endOfDay: answers({ outstanding: r.saraOutstanding.ar, priorities: r.saraPriorities.ar }),
  });
  await review(director, saras, () => ({ result: "approved" }), r.saraReviewNote.ar);

  const omars = await sendOwn(omar, {
    title: r.omarTitle.ar,
    reviewerIds,
    activities: [
      done(r.testListings.ar, r.testListingsOutcome.ar),
      done(r.contactEmails.ar, r.contactEmailsOutcome.ar),
    ],
    endOfDay: answers({ challenges: r.omarChallenge.ar, challengePriority: "medium" }),
  });
  await review(director, omars, (index) =>
    index === 0 ? { result: "approved" } : { result: "changes", feedback: r.omarFeedback.ar },
  );

  const { ids } = await director.write<{ ids: string[] }>("POST", `${AT}/requests`, {
    title: r.weeklyTitle.ar,
    personIds: [
      await ctx.userId(staffEmail("account_manager")),
      await ctx.userId(staffEmail("super_admin")),
    ],
    dueDate: daysFromToday(2),
    activities: [r.updateProjects.ar, r.waitingPosts.ar, r.nextWeekRisks.ar].map((title) => ({
      title,
      details: null,
    })),
  });
  const sarasCopy = await copyOf(director, ids, await ctx.userId(staffEmail("account_manager")));
  const [first, second] = (await sara.get<OpenedReport>(`${AT}/${sarasCopy}`)).activities;
  await sara.write("PUT", `${AT}/${sarasCopy}/activities/${first!.id}`, {
    status: "done",
    outcome: r.updateProjectsOutcome.ar,
  });
  await sara.write("PUT", `${AT}/${sarasCopy}/activities/${second!.id}`, {
    status: "in_progress",
    outcome: null,
  });
}

async function sendOwn(author: Visitor, body: object): Promise<string> {
  const { id } = await author.write<{ id: string }>("POST", AT, body);
  await author.write("POST", `${AT}/${id}/send`);
  return id;
}

type Verdict = { result: "approved" } | { result: "changes"; feedback: string };

async function review(
  reviewer: Visitor,
  reportId: string,
  verdictFor: (index: number) => Verdict,
  note: string | null = null,
) {
  const report = await reviewer.get<OpenedReport>(`${AT}/${reportId}`);
  await reviewer.write("POST", `${AT}/${reportId}/review`, {
    verdicts: report.activities.map((activity, index) => ({
      activityId: activity.id,
      ...verdictFor(index),
    })),
    note,
    version: report.version,
  });
}

/** Each person asked gets a copy of their own; this finds the one by the given author. */
async function copyOf(requester: Visitor, ids: string[], authorId: string): Promise<string> {
  for (const id of ids) {
    const report = await requester.get<OpenedReport>(`${AT}/${id}`);
    if (report.author.id === authorId) return id;
  }
  throw new Error("The showcase can't find the requested report");
}
