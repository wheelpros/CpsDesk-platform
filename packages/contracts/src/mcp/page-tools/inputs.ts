import type { z } from "zod";
import type { pageChangeAreas } from "./areas";
import { clientChangeInputs } from "./clients";
import { contentChangeInputs } from "./content";
import { projectChangeInputs } from "./projects";

export const pageChangeInputs = {
  ...clientChangeInputs,
  ...projectChangeInputs,
  ...contentChangeInputs,
} satisfies Record<keyof typeof pageChangeAreas, z.ZodObject>;
