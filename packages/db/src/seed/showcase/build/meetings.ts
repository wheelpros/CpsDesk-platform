import type { DemoMeetings } from "../../data/demo-meetings";
import type { SampleTexts } from "../sample-texts";
import { meetingTexts } from "../shared/office-texts";

const NINE_TO_FIVE: [string, string][] = [["09:00", "17:00"]];

/** The Account Manager's Gulf week, three meetings with the first client and a first call with the second. */
export const meetingsOf = ({ meetings: { topics, requestNote } }: SampleTexts): DemoMeetings => ({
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
  topics: [topics[0].ar, topics[1].ar, topics[2].ar, meetingTexts.firstCall.ar],
  requestNote: requestNote.ar,
});
