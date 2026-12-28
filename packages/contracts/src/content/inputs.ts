import { z } from "zod";
import { assignedInputs, type InputState } from "../shared/assigned-inputs";
import type { CONTENT_FILE_KINDS } from "./limits";

/** What a teammate can fill in on a post; the file lists go by their kind. */
export const POST_INPUTS = ["caption", "link", "image", "client", "team_image", "team"] as const;
export const postInputSchema = z.enum(POST_INPUTS);
export type PostInput = z.infer<typeof postInputSchema>;
export const postInputsSchema = assignedInputs(POST_INPUTS);

export const postInputState = (post: {
  hasCaption: boolean;
  hasLink: boolean;
  fileKinds: readonly (typeof CONTENT_FILE_KINDS)[number][];
}): InputState<PostInput> => ({
  caption: post.hasCaption,
  link: post.hasLink,
  image: post.fileKinds.includes("image"),
  client: post.fileKinds.includes("client"),
  team_image: post.fileKinds.includes("team_image"),
  team: post.fileKinds.includes("team"),
});
