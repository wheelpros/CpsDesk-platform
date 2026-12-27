import { LOCALES } from "../../schema";
import type { DemoText } from "../demo-text-type";

const isDemoText = (value: object): value is DemoText => LOCALES.every((locale) => locale in value);

/** Every text anywhere inside, so a set of samples needs no list of its own texts. */
export function textsIn(value: unknown): DemoText[] {
  if (typeof value !== "object" || value === null) return [];
  if (isDemoText(value)) return [value];
  return Object.values(value).flatMap(textsIn);
}
