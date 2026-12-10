import type { Locale } from "@cpsdesk/contracts";
import { ar } from "./ar";
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import type { MeetingCopy } from "./meeting-copy";

export type { MeetingEvent } from "./meeting-copy";

export const MEETING_COPY: Record<Locale, MeetingCopy> = { en, ar, fr, de, es, it };
