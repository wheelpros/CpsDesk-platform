import type { DemoBusinessType } from "../../schema";
import type { BusinessType } from "./business-types";
import { marketingAgency } from "./marketing-agency";
import { creativeStudio } from "./creative-studio";
import { consultancy } from "./consultancy";
import { accounting } from "./accounting";
import { lawFirm } from "./law-firm";
import { architecture } from "./architecture";
import { sampleSetOf, type SampleSet } from "./sample-set";
import { inquiryTexts } from "./shared/inquiry-texts";
import { announcements, approvals, meetingTexts, workNotes } from "./shared/office-texts";
import { people } from "./shared/people";
import { reportTexts } from "./shared/report-texts";
import { textsIn } from "./texts-in";

/** The demo of each type of company. */
export const sampleSets: Record<BusinessType, SampleSet> = {
  marketing_agency: sampleSetOf(marketingAgency),
  creative_studio: sampleSetOf(creativeStudio),
  consultancy: sampleSetOf(consultancy),
  accounting: sampleSetOf(accounting),
  law_firm: sampleSetOf(lawFirm),
  architecture: sampleSetOf(architecture),
};

export function sampleFor(type: DemoBusinessType): SampleSet {
  const sample: SampleSet | undefined = sampleSets[type as BusinessType];
  if (!sample) throw new Error(`There is no sample data for ${type} yet.`);
  return sample;
}

/** What every type says the same way. */
export const sharedSampleTexts = {
  people,
  announcements,
  approvals,
  meetings: meetingTexts,
  workNotes,
  inquiry: inquiryTexts,
  reports: reportTexts,
};

/** Every value a demo stores, in each portal language. */
export const showcaseTexts = [
  ...textsIn(sharedSampleTexts),
  ...Object.values(sampleSets).flatMap((sample) => textsIn(sample.texts)),
];
