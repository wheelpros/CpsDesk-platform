import type { DemoText } from "../../demo-text-type";
import { companies } from "./companies";
import { meetingTexts } from "./meetings";
import { people } from "./people";
import { foodAndHealthProjects } from "./projects-food-health";
import { propertyAndRetailProjects } from "./projects-property-retail";
import { workNotes } from "./work-notes";

/** Every value the showcase stores, in each portal language. */
export const showcaseTexts: readonly DemoText[] = [
  people,
  companies,
  foodAndHealthProjects,
  propertyAndRetailProjects,
  workNotes,
  meetingTexts,
].flatMap((group) => Object.values(group));
