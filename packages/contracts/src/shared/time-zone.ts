import { z } from "zod";

/** An IANA zone the runtime knows, like "Asia/Riyadh". */
export const timeZoneSchema = z
  .string()
  .min(1)
  .max(64)
  .refine((zone) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  }, "Choose a time zone from the list");
