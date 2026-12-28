/* What the API answers about content posts: the staff shape, and the client's narrower one. */
import { z } from "zod";
import { approvalFields, approvalStateSchema } from "../shared/approvals";
import { inputLockSchema } from "../shared/assigned-inputs";
import { estimateFields } from "../shared/estimates";
import { pageOf } from "../shared/paging";
import { storedFileSchema } from "../phases/replies";
import { projectStaffMemberSchema } from "../projects/replies";
import { postInputSchema } from "./inputs";
import {
  CONTENT_PRIORITIES,
  CONTENT_SHAPES,
  CONTENT_STAGES,
  CONTENT_TYPES,
  CONTENT_WORK_STATUSES,
} from "./limits";

export const contentTypeSchema = z.enum(CONTENT_TYPES);
export type ContentType = z.infer<typeof contentTypeSchema>;
export const contentShapeSchema = z.enum(CONTENT_SHAPES);
export type ContentShape = z.infer<typeof contentShapeSchema>;
export const contentStageSchema = z.enum(CONTENT_STAGES);
export type ContentStage = z.infer<typeof contentStageSchema>;
export const contentWorkStatusSchema = z.enum(CONTENT_WORK_STATUSES);
export type ContentWorkStatus = z.infer<typeof contentWorkStatusSchema>;
export const contentPrioritySchema = z.enum(CONTENT_PRIORITIES);

const clientRefSchema = z.object({ id: z.uuid(), name: z.string() });

/** A post as the Content page lists it. */
export const contentCardSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  client: clientRefSchema.nullable(),
  type: contentTypeSchema,
  platform: z.string().nullable(),
  shape: contentShapeSchema,
  stage: contentStageSchema,
  approval: approvalStateSchema.nullable(),
  date: z.iso.date().nullable(),
  time: z.string().nullable(),
  coverUrl: z.string().nullable(),
  imageCount: z.number().int().nonnegative(),
  /** Teammates done, out of all of them; staff only. */
  progress: z.object({ done: z.number().int(), total: z.number().int() }).nullable(),
  /** The row's menu: edit (all of it or one's own part), and delete for publishers and the author; staff only. */
  can: z.object({ edit: z.boolean(), manage: z.boolean() }).nullable(),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type ContentCard = z.infer<typeof contentCardSchema>;

export const contentPageSchema = pageOf(contentCardSchema).extend({
  /** Posts waiting for a client's answer among those the viewer sees. */
  awaiting: z.number().int().nonnegative(),
});
export type ContentPage = z.infer<typeof contentPageSchema>;

/** What the Content page and the post form need to know up front. */
export const contentOptionsSchema = z.object({
  clients: z.array(
    clientRefSchema.extend({
      /** Whether the viewer may ask this client to approve a post of their own. */
      canAskApproval: z.boolean(),
    }),
  ),
  can: z.object({ create: z.boolean(), publish: z.boolean() }),
});
export type ContentOptions = z.infer<typeof contentOptionsSchema>;

export const contentTeamOptionsSchema = z.object({ people: z.array(projectStaffMemberSchema) });
export type ContentTeamOptions = z.infer<typeof contentTeamOptionsSchema>;

export const contentTeammateSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  role: z.string().nullable(),
  photoUrl: z.string().nullable(),
  /** What they fill in here, and all they may change unless they edit the whole post. */
  inputs: z.array(postInputSchema),
  assignmentNote: z.string().nullable(),
  ...estimateFields,
  workNote: z.string().nullable(),
  status: contentWorkStatusSchema,
  active: z.boolean(),
});
export type ContentTeammate = z.infer<typeof contentTeammateSchema>;

const postCore = {
  id: z.uuid(),
  title: z.string(),
  client: clientRefSchema.nullable(),
  type: contentTypeSchema,
  platform: z.string().nullable(),
  shape: contentShapeSchema,
  /** Sanitised by the API on the way in; safe to render. */
  caption: z.string(),
  link: z.string().nullable(),
  date: z.iso.date().nullable(),
  time: z.string().nullable(),
  stage: contentStageSchema,
  images: z.array(storedFileSchema),
  clientFiles: z.array(storedFileSchema),
  ...approvalFields,
};

export const staffPostSchema = z.object({
  view: z.literal("staff"),
  ...postCore,
  priority: contentPrioritySchema,
  dueDate: z.iso.date().nullable(),
  notes: z.string().nullable(),
  /** Published or scheduled, rather than a draft, whatever its approval. */
  published: z.boolean(),
  author: z.string().nullable(),
  /** A client was asked to approve it, or its client sees it now: it stays with that client. */
  clientLocked: z.boolean(),
  teamFiles: z.array(storedFileSchema),
  teamImages: z.array(storedFileSchema),
  teammates: z.array(contentTeammateSchema),
  /** Why teammates can't fill in their inputs just now, if they can't. */
  inputLock: inputLockSchema.nullable(),
  can: z.object({
    edit: z.boolean(),
    /** Change the team and delete: publishers and the author. */
    manage: z.boolean(),
    publish: z.boolean(),
    askApproval: z.boolean(),
    setOwnStatus: z.boolean(),
  }),
  version: z.number().int().positive(),
});
export type StaffPost = z.infer<typeof staffPostSchema>;

/** A post as the client sees it: no team, notes or team files. */
export const clientPostSchema = z.object({
  view: z.literal("client"),
  ...postCore,
  can: z.object({ answer: z.boolean() }),
});
export type ClientPost = z.infer<typeof clientPostSchema>;

export const postSchema = z.discriminatedUnion("view", [staffPostSchema, clientPostSchema]);
export type Post = z.infer<typeof postSchema>;

export const createdPostSchema = z.object({
  id: z.uuid(),
  /** False when an earlier try with the same key had already made it, as it was sent then. */
  isNew: z.boolean(),
});
export type CreatedPost = z.infer<typeof createdPostSchema>;

/** On a client's profile: what the client sees, and what waits for their answer. */
export const clientContentSchema = pageOf(contentCardSchema).extend({
  awaiting: z.array(contentCardSchema),
});
export type ClientContent = z.infer<typeof clientContentSchema>;
