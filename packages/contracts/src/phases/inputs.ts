import { z } from "zod";
import { assignedInputs, type InputState } from "../shared/assigned-inputs";
import type { PHASE_FILE_KINDS } from "./limits";

/** What a teammate can fill in on a phase; the file lists go by their kind. */
export const PHASE_INPUTS = [
  "description",
  "link",
  "cover",
  "client_images",
  "client",
  "gallery",
  "team",
] as const;
export const phaseInputSchema = z.enum(PHASE_INPUTS);
export type PhaseInput = z.infer<typeof phaseInputSchema>;
export const phaseInputsSchema = assignedInputs(PHASE_INPUTS);

export const phaseInputState = (phase: {
  hasDescription: boolean;
  hasLink: boolean;
  hasCover: boolean;
  fileKinds: readonly (typeof PHASE_FILE_KINDS)[number][];
}): InputState<PhaseInput> => ({
  description: phase.hasDescription,
  link: phase.hasLink,
  cover: phase.hasCover,
  client_images: phase.fileKinds.includes("client_images"),
  client: phase.fileKinds.includes("client"),
  gallery: phase.fileKinds.includes("gallery"),
  team: phase.fileKinds.includes("team"),
});
