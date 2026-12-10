import {
  REPORT_VERDICTS,
  type ActivityReport,
  type ReviewReport as ReviewInput,
} from "@cpsdesk/contracts";
import { z } from "zod";

const verdictForm = z
  .object({ activityId: z.string(), result: z.enum(REPORT_VERDICTS), feedback: z.string() })
  .refine(({ result, feedback }) => result === "approved" || Boolean(feedback.trim()), {
    path: ["feedback"],
    message: "reports.review.feedbackRequired",
  });

export const reviewForm = z.object({ verdicts: z.array(verdictForm), note: z.string() });
export type ReviewValues = z.infer<typeof reviewForm>;

/** Everything is approved until the reviewer asks for changes. */
export const reviewValuesOf = (report: ActivityReport): ReviewValues => ({
  verdicts: report.activities.map(({ id }) => ({
    activityId: id,
    result: "approved",
    feedback: "",
  })),
  note: "",
});

export const changesAsked = ({ verdicts }: Pick<ReviewValues, "verdicts">) =>
  verdicts.filter(({ result }) => result === "changes").length;

/** Feedback typed before changing back to approved isn't sent. */
export const reviewInputOf = (values: ReviewValues, version: number): ReviewInput => ({
  verdicts: values.verdicts.map(({ activityId, result, feedback }) =>
    result === "approved" ? { activityId, result } : { activityId, result, feedback },
  ),
  note: values.note,
  version,
});
