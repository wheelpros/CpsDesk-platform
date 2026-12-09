import { INQUIRY_SLUG_MAX_LENGTH, INQUIRY_SLUG_PATTERN } from "@cpsdesk/contracts";

/** A link suggested from a title: lowercase Latin letters and digits joined by single hyphens. */
export function slugFrom(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, INQUIRY_SLUG_MAX_LENGTH)
    .replace(/-+$/, "");
}

export const isSlug = (value: string) =>
  value.length <= INQUIRY_SLUG_MAX_LENGTH && INQUIRY_SLUG_PATTERN.test(value);
