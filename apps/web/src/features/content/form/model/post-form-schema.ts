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
  CONTENT_WORK_NOTE_MAX_LENGTH,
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
    .array(
      z.object({
        userId: z.string(),
        assignmentNote: z.string().max(CONTENT_WORK_NOTE_MAX_LENGTH),
        requireEstimate: z.boolean(),
      }),
    )
    .max(CONTENT_TEAMMATE_LIMIT, "content.form.tooManyPeople"),
  priority: z.enum(CONTENT_PRIORITIES),
  dueDate: z.string(),
  notes: z.string().max(CONTENT_NOTES_MAX_LENGTH, "content.form.tooLong"),
  date: z.string(),
  time: z.string(),
  /** Sent after the save, as its own request: ask the client to approve what was saved. */
  askApproval: z.boolean(),
  /** Who at the client is asked; none asks the owner. */
  approver: z.object({ id: z.string(), name: z.string() }).nullable(),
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
    if (canPublish && values.date && !values.time) {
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
  date: "",
  time: "",
  askApproval: false,
  approver: null,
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
  teammates: post.teammates.map((person) => ({
    userId: person.id,
    assignmentNote: person.assignmentNote ?? "",
    requireEstimate: person.requireEstimate,
  })),
  priority: post.priority,
  dueDate: post.dueDate ?? "",
  notes: post.notes ?? "",
  date: post.date ?? "",
  time: post.time ?? "",
  askApproval: false,
  approver: null,
  approvalNote: "",
});

/** What a save does: keep the post a draft, or publish it, now or on its date. */
export type SaveIntent = "draft" | "publish";

/** Where the post will stand once saved this way, before any approval is asked. */
export const stageAfterSave = (values: PostFormValues, intent: SaveIntent): ContentStage => {
  if (intent === "draft") return "draft";
  return values.date ? "scheduled" : "live";
};

/**
 * The body the API takes: empty fields are none. A draft carries no date, and
 * publishing without one publishes now.
 */
export const postBodyOf = (values: PostFormValues, intent: SaveIntent) => {
  const publishing = intent === "publish";
  const date = publishing ? values.date : "";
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
    publishNow: publishing && !date,
    teammates: values.teammates,
  };
};
