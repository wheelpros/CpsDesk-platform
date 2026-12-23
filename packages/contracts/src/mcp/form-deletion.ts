import { z } from "zod";
import type { AccessScope } from "../connected-apps/access";

export const formDeletionAreas = {
  delete_form: "form_deletion:write",
  delete_team_form: "form_deletion:write",
} as const satisfies Record<string, AccessScope>;

// Any text, so a malformed ID gets the same refusal as a missing one.
const target = z.strictObject({ id: z.string().max(128).describe("UUID") });
export const formDeletionInputs = {
  delete_form: target,
  delete_team_form: target,
} satisfies Record<keyof typeof formDeletionAreas, z.ZodObject>;
