import { PHOTO_ACCEPT, PHOTO_MAX_UPLOAD_BYTES } from "@cpsdesk/contracts";

/**
 * Why a picked file can't be a profile photo, as a locale key, or null. A
 * quick check only, to answer at once; the API reads the bytes themselves.
 */
export function photoProblem(file: Pick<File, "type" | "size">): string | null {
  if (!(PHOTO_ACCEPT as readonly string[]).includes(file.type)) return "profile.photo.wrongType";
  if (file.size > PHOTO_MAX_UPLOAD_BYTES) return "profile.photo.tooBig";
  return null;
}

export const PHOTO_INPUT_ACCEPT = PHOTO_ACCEPT.join(",");
