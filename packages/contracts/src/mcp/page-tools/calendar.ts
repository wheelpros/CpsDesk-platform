import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { availabilitySchema } from "../../meetings/replies";
import { saveAvailabilitySchema } from "../../meetings/requests";

export const calendarReads = {
  get_my_availability: "meetings:read",
} as const satisfies Record<string, AccessScope>;
export const calendarChanges = {
  set_my_availability: "availability:write",
} as const satisfies Record<string, AccessScope>;

export const myAvailabilityInput = z.strictObject({});
export const myAvailabilityOutput = availabilitySchema;

export const calendarChangeInputs = {
  // weekly and timeOff each replace the whole saved list.
  set_my_availability: saveAvailabilitySchema.partial().strict(),
} satisfies Record<keyof typeof calendarChanges, z.ZodObject>;
