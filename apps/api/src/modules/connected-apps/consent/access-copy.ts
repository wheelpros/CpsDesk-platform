import type { Locale } from "@cpsdesk/contracts";
import type { AccessCopy } from "./copy/access-copy.types";
import { ar } from "./copy/ar";
import { de } from "./copy/de";
import { en } from "./copy/en";
import { es } from "./copy/es";
import { fr } from "./copy/fr";
import { it } from "./copy/it";

/** The areas in the person's words, with what the app can and can't do in each. */
export const accessCopy: Record<Locale, AccessCopy> = { ar, de, en, es, fr, it };
