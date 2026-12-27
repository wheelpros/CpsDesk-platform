import type { Agency } from "@cpsdesk/contracts";
import i18n from "i18next";
import logoDark from "./cpsdesk-logo-dark.png";
import logo from "./cpsdesk-logo.png";
import "./sales-look.css";
import strings from "./sales-strings.json" with { type: "json" };

const NAVY = "#27496e";

/**
 * The sales desk is CpsDesk's own, so it wears the website's look instead of
 * an agency's. It is in English only, so its texts are kept out of the locales.
 */
export function dressSalesDesk(desk: Agency): Agency {
  document.documentElement.dataset.site = "sales";
  i18n.addResourceBundle("en", "translation", strings, true);
  return { ...desk, brand: { color: NAVY, logoUrl: logo, logoDarkUrl: logoDark } };
}
