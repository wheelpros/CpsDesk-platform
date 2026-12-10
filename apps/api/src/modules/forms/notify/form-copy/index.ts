import type { Locale } from "@cpsdesk/contracts";
import { ar } from "./ar";
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import type { FormCopy } from "./form-event";
import { fr } from "./fr";
import { it } from "./it";

export type { FormEvent } from "./form-event";

export const FORM_COPY: Record<Locale, FormCopy> = { en, ar, fr, de, es, it };
