import type { Locale } from "@cpsdesk/contracts";
import { ar } from "./ar";
import type { ContractCopy } from "./contract-message";
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";

export type { ContractMessage } from "./contract-message";

export const CONTRACT_COPY: Record<Locale, ContractCopy> = { en, ar, fr, de, es, it };
