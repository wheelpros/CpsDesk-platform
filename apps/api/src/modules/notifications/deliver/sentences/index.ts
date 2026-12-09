import type { Locale } from "@cpsdesk/contracts";
import { ar } from "./ar";
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import type { Sentences } from "./sentence";

export { iso, type Params } from "./sentence";

export const SENTENCES: Record<Locale, Sentences> = { en, ar, fr, de, es, it };
