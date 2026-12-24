import {
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  CONTENT_LINK_MAX_LENGTH,
  CONTENT_NOTES_MAX_LENGTH,
  CONTENT_PLATFORM_MAX_LENGTH,
  CONTENT_PRIORITIES,
  CONTENT_SHAPES,
  CONTENT_TEAMMATE_LIMIT,
  CONTENT_TITLE_MAX_LENGTH,
  CONTENT_TYPES,
  type StaffPost,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { askOnSaveSchema, dontAsk } from "@/features/approvals/ask-on-save";
import { linkField, richTextLength, scheduleProblems } from "@/features/work-form/model/rules";
import type { Schedule, ScheduleBody } from "@/features/work-form/model/schedule";
import { teamBodyOf, teamMemberForm, teamMembersOf } from "@/shared/team/team-member";

/** The client field's value for a post every client sees. An empty field is no choice yet. */
export const PUBLIC_POST = "public";

/** The chosen client; none for a public post, or while nothing is chosen. */
export const clientIdOf = (choice: string) => (choice === PUBLIC_POST ? null : choice || null);

/* The rules the API checks, with the reader's own messages. */
export const postForm = z.object({
  /** A client's id, or PUBLIC_POST. */
  clientId: z.string().min(1, "content.form.clientRequired"),
  title: z
    .string()
    .trim()
    .min(1, "content.form.titleRequired")
    .max(CONTENT_TITLE_MAX_LENGTH, "shared.tooLong"),
  type: z.enum(CONTENT_TYPES),
  platform: z.string().max(CONTENT_PLATFORM_MAX_LENGTH, "shared.tooLong"),
  shape: z.enum(CONTENT_SHAPES),
  caption: z.string(),
  link: linkField(CONTENT_LINK_MAX_LENGTH),
  teammates: z.array(teamMemberForm).max(CONTENT_TEAMMATE_LIMIT, "workTeam.full"),
  priority: z.enum(CONTENT_PRIORITIES),
  dueDate: z.string(),
  notes: z.string().max(CONTENT_NOTES_MAX_LENGTH, "shared.tooLong"),
  date: z.string(),
  time: z.string(),
  /** Asking the client to approve, sent after the save. */
  ask: askOnSaveSchema,
});
export type PostFormValues = z.infer<typeof postForm>;

interface PostRules {
  /** Only publishers may make a public post. */
  canPublish: boolean;
  today: string;
  /** The schedule the post was saved with, when it is being edited. */
  saved?: Schedule;
}

/** The rules that depend on who is writing, the day and what was saved. */
export const postFormFor = ({ canPublish, ...dates }: PostRules) =>
  postForm.superRefine((values, context) => {
    const fail = (path: keyof PostFormValues, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    if (!canPublish && values.clientId === PUBLIC_POST) {
      fail("clientId", "content.form.clientRequired");
    }
    if (richTextLength(values.caption) > CONTENT_CAPTION_TEXT_MAX_LENGTH) {
      fail("caption", "shared.tooLong");
    }
    const { date, time } = scheduleProblems(values, dates);
    if (date) fail("date", date);
    if (time) fail("time", time);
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
  ask: dontAsk(),
});

export const scheduleOf = ({ date, time }: Pick<StaffPost, "date" | "time">): Schedule => ({
  date: date ?? "",
  time: time ?? "",
});

export const postValuesOf = (post: StaffPost): PostFormValues => ({
  clientId: post.client?.id ?? PUBLIC_POST,
  title: post.title,
  type: post.type,
  platform: post.platform ?? "",
  shape: post.shape,
  caption: post.caption,
  link: post.link ?? "",
  teammates: teamMembersOf(post.teammates),
  priority: post.priority,
  dueDate: post.dueDate ?? "",
  notes: post.notes ?? "",
  ...scheduleOf(post),
  ask: dontAsk(),
});

/** The body the API takes: empty fields are none. */
export const postBodyOf = (
  values: PostFormValues,
  schedule: ScheduleBody,
  savedTeam?: StaffPost["teammates"],
) => ({
  title: values.title,
  clientId: clientIdOf(values.clientId),
  platform: values.platform.trim() || null,
  type: values.type,
  shape: values.shape,
  caption: values.caption,
  link: values.link.trim() || null,
  priority: values.priority,
  dueDate: values.dueDate || null,
  notes: values.notes.trim() || null,
  ...schedule,
  teammates: teamBodyOf(values.teammates, savedTeam),
});
