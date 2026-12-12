import { showcaseCopy } from "@cpsdesk/db";
import { staffEmail, type ShowcaseContext } from "../showcase-context";

const { reports: r } = showcaseCopy;
const AT = "/api/activity-reports";

const planned = (title: string) => ({ title, details: null });

/**
 * The Director's side of reports: their own monthly plan, sent to Omar for
 * review, and the daily template the team starts from.
 */
export async function seedReportPlans(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  const { id } = await director.write<{ id: string }>("POST", AT, {
    title: r.monthlyTitle.ar,
    reviewerIds: [await ctx.userId(staffEmail("super_admin"))],
    activities: [
      { ...planned(r.agreeBudgets.ar), status: "done", outcome: r.agreeBudgetsOutcome.ar },
      { ...planned(r.hireDesigner.ar), status: "done", outcome: r.hireDesignerOutcome.ar },
      { ...planned(r.planLeave.ar), status: "in_progress", outcome: null },
    ],
    endOfDay: { outstanding: null, priorities: null, challenges: null, challengePriority: null },
  });
  await director.write("POST", `${AT}/${id}/send`);

  await director.write("POST", `${AT}/templates`, {
    name: r.dailyTemplate.ar,
    activities: [r.replyMessages.ar, r.waitingPosts.ar, r.updatePhases.ar].map(planned),
  });
}
