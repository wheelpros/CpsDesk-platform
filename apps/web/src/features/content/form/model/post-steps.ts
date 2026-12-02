import type { FieldErrors } from "react-hook-form";
import type { PostFormValues } from "./post-form-schema";

/** The form's steps, in order: what the client sees, the team's part, then publishing. */
export const POST_STEPS = ["post", "team", "publish"] as const;
export type PostStep = (typeof POST_STEPS)[number];

const FIELDS_OF: Record<PostStep, readonly (keyof PostFormValues)[]> = {
  post: ["clientId", "title", "type", "platform", "shape", "caption", "link"],
  team: ["teammates", "priority", "dueDate", "notes"],
  publish: ["publishNow", "date", "time", "askApproval", "approvalNote"],
};

export const fieldsOf = (step: PostStep) => FIELDS_OF[step];

/** The steps holding a field that failed, in order, so the reader can go straight to them. */
export function stepsWithErrors(errors: FieldErrors<PostFormValues>): PostStep[] {
  return POST_STEPS.filter((step) => FIELDS_OF[step].some((field) => errors[field]));
}

/** The steps left behind when moving from one step to a later one; none when going back. */
export const stepsPassed = (from: PostStep, to: PostStep): PostStep[] =>
  POST_STEPS.slice(
    POST_STEPS.indexOf(from),
    Math.max(POST_STEPS.indexOf(to), POST_STEPS.indexOf(from)),
  );

export const nextStep = (step: PostStep): PostStep | null =>
  POST_STEPS[POST_STEPS.indexOf(step) + 1] ?? null;

export const previousStep = (step: PostStep): PostStep | null =>
  POST_STEPS[POST_STEPS.indexOf(step) - 1] ?? null;
