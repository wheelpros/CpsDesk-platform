import type { PostFormValues } from "./post-form-schema";

/** The form's steps, in order: what the client sees, the team's part, then publishing. */
export const POST_STEPS = ["post", "team", "publish"] as const;
export type PostStep = (typeof POST_STEPS)[number];

export const POST_STEP_FIELDS: Record<PostStep, readonly (keyof PostFormValues)[]> = {
  post: ["clientId", "title", "type", "platform", "caption", "link", "shape"],
  team: ["teammates", "priority", "dueDate", "notes"],
  publish: ["date", "time", "ask"],
};
