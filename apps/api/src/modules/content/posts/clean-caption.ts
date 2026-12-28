import { BadRequestException } from "@nestjs/common";
import { CONTENT_CAPTION_TEXT_MAX_LENGTH } from "@cpsdesk/contracts";
import { sanitizeRichText } from "../../../core/html/rich-text";

/** The caption as it is stored: only the allowed markup, and no longer than a reader should see. */
export function cleanCaption(html: string): string {
  const caption = sanitizeRichText(html);
  if (caption.textLength > CONTENT_CAPTION_TEXT_MAX_LENGTH) {
    throw new BadRequestException(
      `caption: keep it to ${CONTENT_CAPTION_TEXT_MAX_LENGTH} characters`,
    );
  }
  return caption.html;
}
