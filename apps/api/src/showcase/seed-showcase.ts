import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import type { SampleSet } from "@cpsdesk/db";
import { ShowcaseApi } from "./showcase-api";
import { ShowcaseContext } from "./showcase-context";
import { seedContent } from "./steps/content";
import { seedContracts } from "./steps/contracts/contracts";
import { seedForms } from "./steps/forms";
import { seedHelpCenter } from "./steps/help-center";
import { seedInquiries } from "./steps/inquiries";
import { seedLibrary } from "./steps/library";
import { seedMessages } from "./steps/messages";
import { seedNotesAndAnnouncements } from "./steps/notes";
import { seedPhotos } from "./steps/photos";
import { seedProjectImages } from "./steps/project-images";
import { seedReportPlans } from "./steps/report-plans";
import { seedReports } from "./steps/reports";

const STEPS = [
  ["profile photos", seedPhotos],
  ["project images and covers", seedProjectImages],
  ["client notes and announcements", seedNotesAndAnnouncements],
  ["Help Center", seedHelpCenter],
  ["messages", seedMessages],
  ["content posts", seedContent],
  ["forms", seedForms],
  ["inquiries", seedInquiries],
  ["files library", seedLibrary],
  ["contracts", seedContracts],
  ["activity reports", seedReports],
  ["report plans and templates", seedReportPlans],
] as const;

/** The demo agency to fill: where it answers, its people's password and whose work it shows. */
export interface ShowcaseSite {
  host: string;
  password: string;
  sample: SampleSet;
}

/**
 * Fills the rest of a freshly seeded demo site through its own API: what
 * people would add by hand, from photos to chats, in the agency's language.
 */
export async function seedShowcase(
  app: NestFastifyApplication,
  site: ShowcaseSite,
  log: (line: string) => void = () => {},
): Promise<void> {
  const ctx = new ShowcaseContext(new ShowcaseApi(app, site.host), site.password, site.sample);
  for (const [name, step] of STEPS) {
    log(`Adding ${name}…`);
    await step(ctx);
  }
}
