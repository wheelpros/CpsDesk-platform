import { WEEKDAYS, type SaveAvailability } from "@cpsdesk/contracts";

export type Weekday = (typeof WEEKDAYS)[number];
export type AvailabilityDraft = SaveAvailability;
