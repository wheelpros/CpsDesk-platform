import type { z } from "zod";
import type { pageChangeAreas } from "./areas";
import { clientChangeInputs } from "./clients";

export const pageChangeInputs = {
  ...clientChangeInputs,
} satisfies Record<keyof typeof pageChangeAreas, z.ZodObject>;
