import type { z } from "zod";
import type { pageChangeAreas } from "./areas";
import { clientChangeInputs } from "./clients";
import { contentChangeInputs } from "./content";
import { projectChangeInputs } from "./projects";
import { formChangeInputs } from "./forms";
import { inquiryChangeInputs } from "./inquiries";
import { fileChangeInputs } from "./files";
import { contractChangeInputs } from "./client-contracts";
import { calendarChangeInputs } from "./calendar";
import { messageChangeInputs } from "./messages";
import { notificationChangeInputs } from "./notifications";
import { reportChangeInputs } from "./reports";
import { settingsChangeInputs } from "./settings";
import { accountPageChangeInputs } from "./client-accounts";

export const pageChangeInputs = {
  ...clientChangeInputs,
  ...projectChangeInputs,
  ...contentChangeInputs,
  ...formChangeInputs,
  ...inquiryChangeInputs,
  ...fileChangeInputs,
  ...contractChangeInputs,
  ...calendarChangeInputs,
  ...messageChangeInputs,
  ...notificationChangeInputs,
  ...reportChangeInputs,
  ...settingsChangeInputs,
  ...accountPageChangeInputs,
} satisfies Record<keyof typeof pageChangeAreas, z.ZodObject>;
