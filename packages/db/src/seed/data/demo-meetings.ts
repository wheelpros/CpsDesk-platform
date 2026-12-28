import type { WeeklyHours } from "../../schema";
import { sampleSets } from "../showcase";

export interface DemoMeetings {
  zone: string;
  /** The Account Manager's working hours. */
  week: WeeklyHours;
  /** Topics of the four seeded meetings, in the order they are booked. */
  topics: [string, string, string, string];
  /** The client's note on their own request. */
  requestNote: string;
}

const NINE_TO_FIVE: [string, string][] = [["09:00", "17:00"]];

/** Each demo agency's meetings, by subdomain. */
export const demoMeetings: Record<string, DemoMeetings> = {
  acme: {
    zone: "Europe/London",
    week: {
      mon: NINE_TO_FIVE,
      tue: NINE_TO_FIVE,
      wed: NINE_TO_FIVE,
      thu: NINE_TO_FIVE,
      fri: [["09:00", "13:00"]],
      sat: [],
      sun: [],
    },
    topics: [
      "Q1 campaign kickoff",
      "Website copy review",
      "Ad budget sign-off",
      "New season offers",
    ],
    requestNote: "Homepage and About page.",
  },
  beta: {
    zone: "Asia/Riyadh",
    // The Gulf week: Sunday to Thursday.
    week: {
      sun: NINE_TO_FIVE,
      mon: NINE_TO_FIVE,
      tue: NINE_TO_FIVE,
      wed: NINE_TO_FIVE,
      thu: NINE_TO_FIVE,
      fri: [],
      sat: [],
    },
    topics: [
      "انطلاق حملة الربع الأول",
      "مراجعة نصوص الموقع",
      "اعتماد ميزانية الإعلانات",
      "عروض الموسم الجديد",
    ],
    requestNote: "الصفحة الرئيسية وصفحة من نحن.",
  },
  demo: sampleSets.marketing_agency.meetings,
};
