import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { ShowcaseApi } from "./showcase-api";
import { ShowcaseContext } from "./showcase-context";
import { seedContent } from "./steps/content";
import { seedForms } from "./steps/forms";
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
  ["messages", seedMessages],
  ["content posts", seedContent],
  ["forms", seedForms],
  ["inquiries", seedInquiries],
  ["files library", seedLibrary],
  ["activity reports", seedReports],
  ["report plans and templates", seedReportPlans],
] as const;

/**
 * Fills the rest of a freshly seeded demo site through its own API: what
 * people would add by hand, from photos to chats, in the agency's language.
 */
export async function seedShowcase(
  app: NestFastifyApplication,
  host: string,
  password: string,
  log: (line: string) => void = () => {},
): Promise<void> {
  const ctx = new ShowcaseContext(new ShowcaseApi(app, host), password);
  for (const [name, step] of STEPS) {
    log(`Adding ${name}…`);
    await step(ctx);
  }
}
