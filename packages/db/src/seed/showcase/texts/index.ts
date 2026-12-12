import type { DemoText } from "../../demo-text-type";
import { companies } from "./companies";
import { contentTexts } from "./content";
import { formTexts } from "./forms";
import { inquiryTexts } from "./inquiries";
import { libraryTexts } from "./library";
import { messageTexts } from "./messages";
import { noteTexts } from "./notes";
import { meetingTexts } from "./meetings";
import { people } from "./people";
import { foodAndHealthProjects } from "./projects-food-health";
import { propertyAndRetailProjects } from "./projects-property-retail";
import { reportPlanTexts } from "./report-plans";
import { reportTexts } from "./reports";
import { workNotes } from "./work-notes";

/** The showcase's values by area, for the steps that write them through the API. */
export const showcaseCopy = {
  people,
  companies,
  projects: { ...foodAndHealthProjects, ...propertyAndRetailProjects },
  messages: messageTexts,
  content: contentTexts,
  notes: noteTexts,
  forms: formTexts,
  inquiries: inquiryTexts,
  library: libraryTexts,
  reports: { ...reportTexts, ...reportPlanTexts },
};

/** Every value the showcase stores, in each portal language. */
export const showcaseTexts: readonly DemoText[] = [
  people,
  companies,
  foodAndHealthProjects,
  propertyAndRetailProjects,
  workNotes,
  meetingTexts,
  messageTexts,
  contentTexts,
  noteTexts,
  formTexts,
  inquiryTexts,
  libraryTexts,
  reportTexts,
  reportPlanTexts,
].flatMap((group) => Object.values(group));
