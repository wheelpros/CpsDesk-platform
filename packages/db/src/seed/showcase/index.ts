import type { DemoBusinessType } from "../../schema";
import { accounting } from "./accounting";
import { architecture } from "./architecture";
import { consultancy } from "./consultancy";
import { creativeStudio } from "./creative-studio";
import { lawFirm } from "./law-firm";
import { marketingAgency } from "./marketing-agency";
import { sampleSetOf, type SampleSet } from "./sample-set";
import { contractTexts } from "./shared/contract-texts";
import { helpQuestions } from "./shared/help-texts";
import { inquiryTexts } from "./shared/inquiry-texts";
import { announcements, approvals, meetingTexts, workNotes } from "./shared/office-texts";
import { people } from "./shared/people";
import { reportTexts } from "./shared/report-texts";
import { textsIn } from "./texts-in";

/** The demo of each type of company. */
export const sampleSets: Record<DemoBusinessType, SampleSet> = {
  marketing_agency: sampleSetOf(marketingAgency),
  creative_studio: sampleSetOf(creativeStudio),
  consultancy: sampleSetOf(consultancy),
  accounting: sampleSetOf(accounting),
  law_firm: sampleSetOf(lawFirm),
  architecture: sampleSetOf(architecture),
};

/** What every type says the same way. */
export const sharedSampleTexts = {
  people,
  announcements,
  approvals,
  contracts: contractTexts,
  meetings: meetingTexts,
  workNotes,
  inquiry: inquiryTexts,
  reports: reportTexts,
  helpQuestions,
};

/** Every value a demo stores, in each portal language. */
export const showcaseTexts = [
  ...textsIn(sharedSampleTexts),
  ...Object.values(sampleSets).flatMap(({ texts, contracts }) => textsIn([texts, contracts])),
];
