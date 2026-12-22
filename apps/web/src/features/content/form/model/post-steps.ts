import type { PostFormValues } from "./post-form-schema";

/** The form's steps, in order: the post with its brief, the people on it, then publishing. */
export const POST_STEPS = ["post", "team", "publish"] as const;
export type PostStep = (typeof POST_STEPS)[number];

export const POST_STEP_FIELDS: Record<PostStep, readonly (keyof PostFormValues)[]> = {
  post: [
    "clientId",
    "title",
    "type",
    "platform",
    "shape",
    "caption",
    "link",
    "priority",
    "dueDate",
    "notes",
  ],
  team: ["teammates"],
  publish: ["date", "time", "askApproval", "approver", "approvalNote"],
};
