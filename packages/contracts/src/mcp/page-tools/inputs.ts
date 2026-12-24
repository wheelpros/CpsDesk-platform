import type { z } from "zod";
import type { pageChangeAreas } from "./areas";
import { clientChangeInputs } from "./clients";
import { contentChangeInputs } from "./content";
import { projectChangeInputs } from "./projects";
import { formChangeInputs } from "./forms";
import { inquiryChangeInputs } from "./inquiries";
import { fileChangeInputs } from "./files";

export const pageChangeInputs = {
  ...clientChangeInputs,
  ...projectChangeInputs,
  ...contentChangeInputs,
  ...formChangeInputs,
  ...inquiryChangeInputs,
  ...fileChangeInputs,
} satisfies Record<keyof typeof pageChangeAreas, z.ZodObject>;
