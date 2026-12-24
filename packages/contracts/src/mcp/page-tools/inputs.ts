import type { z } from "zod";
import type { pageChangeAreas } from "./areas";
import { clientChangeInputs } from "./clients";
import { projectChangeInputs } from "./projects";

export const pageChangeInputs = {
  ...clientChangeInputs,
  ...projectChangeInputs,
} satisfies Record<keyof typeof pageChangeAreas, z.ZodObject>;
