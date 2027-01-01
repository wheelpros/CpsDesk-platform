import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { postInputSchema } from "../../content/inputs";
import { staffPostSchema } from "../../content/replies";
import { updatePostSchema } from "../../content/requests";
import { phaseInputSchema } from "../../phases/inputs";
import { staffPhaseSchema } from "../../phases/replies";
import { updatePhaseSchema } from "../../phases/requests";
import { recordId } from "../paging";

/** The inputs a colleague gave the person on a post or a phase. Reading them comes with writing. */
export const assignedInputReads = {
  get_my_post_inputs: "assigned_inputs:write",
  get_my_phase_inputs: "assigned_inputs:write",
} as const satisfies Record<string, AccessScope>;
export const assignedInputChanges = {
  fill_my_post_inputs: "assigned_inputs:write",
  fill_my_phase_inputs: "assigned_inputs:write",
} as const satisfies Record<string, AccessScope>;

const post = z.strictObject({ id: recordId });
const phase = post.extend({ projectId: recordId });

/** What was asked of them, which inputs are theirs, and why those are closed, if they are. */
const part = { assignmentNote: z.string().nullable() };
export const myPostInputsInput = post;
export const myPostInputsOutput = staffPostSchema
  .pick({ id: true, title: true, caption: true, link: true, inputLock: true })
  .extend({ ...part, given: z.array(postInputSchema), missing: z.array(postInputSchema) })
  .strict();
export const myPhaseInputsInput = phase;
export const myPhaseInputsOutput = staffPhaseSchema
  .pick({ id: true, title: true, description: true, link: true, inputLock: true })
  .extend({ ...part, given: z.array(phaseInputSchema), missing: z.array(phaseInputSchema) })
  .strict();

const { caption, link: postLink } = updatePostSchema.shape;
const { description, link: phaseLink } = updatePhaseSchema.shape;
const RICH_TEXT = "Replaces the text there. Plain formatting in HTML is kept.";
export const assignedInputInputs = {
  fill_my_post_inputs: post.extend({
    caption: caption.optional().describe(RICH_TEXT),
    link: postLink.optional(),
  }),
  fill_my_phase_inputs: phase.extend({
    description: description.optional().describe(RICH_TEXT),
    link: phaseLink.optional(),
  }),
} satisfies Record<keyof typeof assignedInputChanges, z.ZodObject>;
