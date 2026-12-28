/* What staff and clients send about content posts. */
import { z } from "zod";
import { rewritten } from "../shared/assigned-inputs";
import { optionalText } from "../shared/contact-fields";
import { estimateMinutesSchema } from "../shared/estimates";
import { idempotencyKeySchema, isoDateSchema, saveKeySchema } from "../projects/requests";
import { postInputsSchema } from "./inputs";
import {
  CONTENT_CAPTION_HTML_MAX_LENGTH,
  CONTENT_FILE_KINDS,
  CONTENT_LINK_MAX_LENGTH,
  CONTENT_NOTES_MAX_LENGTH,
  CONTENT_PLATFORM_MAX_LENGTH,
  CONTENT_PRIORITIES,
  CONTENT_SHAPES,
  CONTENT_SORTS,
  CONTENT_STAGES,
  CONTENT_TEAMMATE_LIMIT,
  CONTENT_TITLE_MAX_LENGTH,
  CONTENT_TYPES,
  CONTENT_WORK_NOTE_MAX_LENGTH,
  CONTENT_WORK_STATUSES,
} from "./limits";

const linkSchema = optionalText(CONTENT_LINK_MAX_LENGTH).refine(
  (value) => value === null || z.url({ protocol: /^https?$/ }).safeParse(value).success,
  "Enter a web address starting with http:// or https://",
);

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:30");

/** Rich text. The API keeps only the allowed markup and counts the text that's left. */
const captionSchema = z.string().max(CONTENT_CAPTION_HTML_MAX_LENGTH);

const postFields = z.object({
  title: z.string().trim().min(1).max(CONTENT_TITLE_MAX_LENGTH),
  /** Empty is a public post that every client sees. */
  clientId: z.uuid().nullable(),
  platform: optionalText(CONTENT_PLATFORM_MAX_LENGTH),
  type: z.enum(CONTENT_TYPES),
  shape: z.enum(CONTENT_SHAPES),
  caption: captionSchema,
  link: linkSchema,
  priority: z.enum(CONTENT_PRIORITIES),
  dueDate: isoDateSchema.nullable(),
  notes: optionalText(CONTENT_NOTES_MAX_LENGTH),
  /** A date or this switch publishes the post; neither keeps it a draft. Needs content.publish. */
  date: isoDateSchema.nullable(),
  time: timeSchema.nullable(),
  publishNow: z.boolean(),
  /** Keeps it a draft whatever else is sent; its date is then only the one planned. */
  keepDraft: z.boolean().optional(),
  /**
   * Who works on it and which inputs each fills in. Whoever manages the
   * post's team may set each person's progress; anything left out stays as it
   * is. They save their own part themselves (PUT .../my-part).
   */
  teammates: z
    .array(
      z.object({
        userId: z.uuid(),
        status: z.enum(CONTENT_WORK_STATUSES).optional(),
        inputs: postInputsSchema.optional(),
        assignmentNote: z.string().trim().max(CONTENT_WORK_NOTE_MAX_LENGTH).optional(),
        requireEstimate: z.boolean().optional(),
      }),
    )
    .max(CONTENT_TEAMMATE_LIMIT),
});

export const createPostSchema = postFields.extend({ idempotencyKey: idempotencyKeySchema });
export type CreatePost = z.infer<typeof createPostSchema>;
export type CreatePostInput = z.input<typeof createPostSchema>;

export const updatePostSchema = postFields.extend({
  version: z.number().int().positive(),
  saveKey: saveKeySchema,
});
export type UpdatePost = z.infer<typeof updatePostSchema>;
export type UpdatePostInput = z.input<typeof updatePostSchema>;

/** ?page=&search=&type=&stage=&client=&sort= on the Content page. A malformed filter is no filter. */
export const contentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  search: z.string().trim().max(150).optional().catch(undefined),
  type: z.enum(CONTENT_TYPES).optional().catch(undefined),
  stage: z.enum(CONTENT_STAGES).optional().catch(undefined),
  /** A client's id, or "public" for posts with no client. */
  client: z
    .union([z.uuid(), z.literal("public")])
    .optional()
    .catch(undefined),
  /** Only posts waiting for this client's own answer. */
  toAnswer: z.literal("true").optional().catch(undefined),
  sort: z.enum(CONTENT_SORTS).catch("newest"),
});
export type ContentListQuery = z.infer<typeof contentListQuerySchema>;

/** ?client= on team options: whose team the post's people come from; empty for a public post. */
export const contentTeamQuerySchema = z.object({ client: z.uuid().optional().catch(undefined) });
export type ContentTeamQuery = z.infer<typeof contentTeamQuerySchema>;

export const myPostStatusSchema = z.object({
  status: z.enum(CONTENT_WORK_STATUSES),
  estimateMinutes: estimateMinutesSchema.optional(),
});
export type MyPostStatus = z.infer<typeof myPostStatusSchema>;

export const myPostEstimateSchema = z.object({
  estimateMinutes: estimateMinutesSchema,
});
export type MyPostEstimate = z.infer<typeof myPostEstimateSchema>;

export const myPostNoteSchema = z.object({ workNote: optionalText(CONTENT_WORK_NOTE_MAX_LENGTH) });
export type MyPostNote = z.infer<typeof myPostNoteSchema>;

/** A teammate's whole part, saved at once: the inputs they were given that are text, and their work. */
export const myPostPartSchema = myPostStatusSchema.extend({
  caption: rewritten(captionSchema).optional(),
  link: rewritten(linkSchema).optional(),
  ...myPostNoteSchema.shape,
});
export type MyPostPart = z.infer<typeof myPostPartSchema>;
export type MyPostPartInput = z.input<typeof myPostPartSchema>;

export const contentFileQuerySchema = z.object({ kind: z.enum(CONTENT_FILE_KINDS) });
export type ContentFileKind = z.infer<typeof contentFileQuerySchema>["kind"];
