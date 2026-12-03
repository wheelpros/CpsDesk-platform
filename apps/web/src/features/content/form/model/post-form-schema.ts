import {
  CONTENT_APPROVAL_TEXT_MAX_LENGTH,
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  CONTENT_LINK_MAX_LENGTH,
  CONTENT_NOTES_MAX_LENGTH,
  CONTENT_PLATFORM_MAX_LENGTH,
  CONTENT_PRIORITIES,
  CONTENT_SHAPES,
  CONTENT_TEAMMATE_LIMIT,
  CONTENT_TITLE_MAX_LENGTH,
  CONTENT_TYPES,
  CONTENT_WORK_STATUSES,
  type ContentStage,
  type StaffPost,
} from "@cpsdesk/contracts";
import { z } from "zod";

const webLink = (value: string) => {
  if (!value.trim()) return true;
  try {
    return ["http:", "https:"].includes(new URL(value.trim()).protocol);
  } catch {
    return false;
  }
};

/* The rules the API checks, with the reader's own messages. */
export const postForm = z.object({
  /** Empty is a public post, which every client sees. */
  clientId: z.string(),
  title: z
    .string()
    .trim()
    .min(1, "content.form.titleRequired")
    .max(CONTENT_TITLE_MAX_LENGTH, "content.form.tooLong"),
  type: z.enum(CONTENT_TYPES),
  platform: z.string().max(CONTENT_PLATFORM_MAX_LENGTH, "content.form.tooLong"),
  shape: z.enum(CONTENT_SHAPES),
  caption: z.string(),
  link: z
    .string()
    .max(CONTENT_LINK_MAX_LENGTH, "content.form.tooLong")
    .refine(webLink, "content.form.linkInvalid"),
  teammates: z
    .array(z.object({ userId: z.string(), status: z.enum(CONTENT_WORK_STATUSES) }))
    .max(CONTENT_TEAMMATE_LIMIT, "content.form.tooManyPeople"),
  priority: z.enum(CONTENT_PRIORITIES),
  dueDate: z.string(),
  notes: z.string().max(CONTENT_NOTES_MAX_LENGTH, "content.form.tooLong"),
  publishNow: z.boolean(),
  date: z.string(),
  time: z.string(),
  /** Sent after the save, as its own request: ask the client to approve what was saved. */
  askApproval: z.boolean(),
  approvalNote: z.string().max(CONTENT_APPROVAL_TEXT_MAX_LENGTH, "content.form.tooLong"),
});
export type PostFormValues = z.infer<typeof postForm>;

/** Counts what the reader sees in the caption, the way the editor and the API do. */
const captionLength = (html: string) =>
  [...(new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").trim()].length;

/**
 * The rules that depend on who is writing: only publishers may leave the client
 * empty (a public post) or schedule, and a schedule needs both its day and time.
 */
export const postFormFor = (canPublish: boolean) =>
  postForm.superRefine((values, context) => {
    const fail = (path: keyof PostFormValues, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    if (!canPublish && !values.clientId) fail("clientId", "content.form.clientRequired");
    if (canPublish && !values.publishNow && values.date && !values.time) {
      fail("time", "content.form.timeRequired");
    }
    if (captionLength(values.caption) > CONTENT_CAPTION_TEXT_MAX_LENGTH) {
      fail("caption", "content.form.tooLong");
    }
  });

export const emptyPost = (): PostFormValues => ({
  clientId: "",
  title: "",
  type: "social",
  platform: "",
  shape: "square",
  caption: "",
  link: "",
  teammates: [],
  priority: "medium",
  dueDate: "",
  notes: "",
  publishNow: false,
  date: "",
  time: "",
  askApproval: false,
  approvalNote: "",
});

export const postValuesOf = (post: StaffPost): PostFormValues => ({
  clientId: post.client?.id ?? "",
  title: post.title,
  type: post.type,
  platform: post.platform ?? "",
  shape: post.shape,
  caption: post.caption,
  link: post.link ?? "",
  teammates: post.teammates.map((person) => ({ userId: person.id, status: person.status })),
  priority: post.priority,
  dueDate: post.dueDate ?? "",
  notes: post.notes ?? "",
  publishNow: post.stage === "live" && !post.date,
  date: post.date ?? "",
  time: post.time ?? "",
  askApproval: false,
  approvalNote: "",
});

/** Where the post will stand once saved, before any approval is asked. */
export function stageAfterSave(values: PostFormValues, canPublish: boolean): ContentStage {
  if (!canPublish) return "draft";
  if (values.publishNow) return "live";
  return values.date ? "scheduled" : "draft";
}

/**
 * The body the API takes: empty fields are none. Only publishers send a date
 * or publish; publishing now drops any date typed before.
 */
export const postBodyOf = (values: PostFormValues, canPublish: boolean) => {
  const publishNow = canPublish && values.publishNow;
  const date = canPublish && !publishNow ? values.date : "";
  return {
    title: values.title,
    clientId: values.clientId || null,
    platform: values.platform.trim() || null,
    type: values.type,
    shape: values.shape,
    caption: values.caption,
    link: values.link.trim() || null,
    priority: values.priority,
    dueDate: values.dueDate || null,
    notes: values.notes.trim() || null,
    date: date || null,
    time: date && values.time ? values.time : null,
    publishNow,
    teammates: values.teammates.map(({ userId, status }) => ({ userId, status })),
  };
};
