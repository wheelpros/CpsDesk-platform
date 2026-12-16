import { PHOTO_ACCEPT, PHOTO_MAX_UPLOAD_BYTES } from "@cpsdesk/contracts";

/**
 * Why a picked file can't be a photo or a logo, as a locale key, or null. A
 * quick check only, to answer at once; the API reads the bytes themselves.
 */
export function imageFileProblem(file: Pick<File, "type" | "size">): string | null {
  if (!(PHOTO_ACCEPT as readonly string[]).includes(file.type)) return "shared.image.wrongType";
  if (file.size > PHOTO_MAX_UPLOAD_BYTES) return "shared.image.tooBig";
  return null;
}

export const IMAGE_INPUT_ACCEPT = PHOTO_ACCEPT.join(",");
