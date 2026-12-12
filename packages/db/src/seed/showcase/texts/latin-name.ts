import type { DemoText } from "../../demo-text-type";

/** A person's or brand's name: Arabic script, and one spelling for every Latin-script language. */
export const latinName = (ar: string, latin: string): DemoText => ({
  ar,
  en: latin,
  fr: latin,
  de: latin,
  es: latin,
  it: latin,
});
