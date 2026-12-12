import type { DemoMeetings } from "../data/demo-meetings";
import { meetingTexts as m } from "./texts/meetings";
import { workNotes } from "./texts/work-notes";
import { propertyAndRetailProjects } from "./texts/projects-property-retail";

const NINE_TO_FIVE: [string, string][] = [["09:00", "17:00"]];

/** The Account Manager's Gulf week and the four showcase meetings. */
export const showcaseMeetings: DemoMeetings = {
  zone: "Asia/Riyadh",
  week: {
    sun: NINE_TO_FIVE,
    mon: NINE_TO_FIVE,
    tue: NINE_TO_FIVE,
    wed: NINE_TO_FIVE,
    thu: NINE_TO_FIVE,
    fri: [],
    sat: [],
  },
  topics: [m.appReview.ar, m.menuPhotos.ar, m.loyaltyPlan.ar, m.firstCall.ar],
  requestNote: m.requestNote.ar,
};

/** The phase the Director signs off, so their My tasks isn't empty. */
export const showcaseDirectorPhase = {
  title: propertyAndRetailProjects.landingPage.ar,
  note: workNotes.approval.ar,
};
