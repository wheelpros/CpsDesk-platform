import { BadRequestException } from "@nestjs/common";
import { HELP_ANSWER_HTML_MAX_LENGTH, HELP_ANSWER_TEXT_MAX_LENGTH } from "@cpsdesk/contracts";
import { sanitizeRichText } from "../../core/html/rich-text";

/** An answer as it is stored: only the allowed markup, with something to read, and not too long. */
export function cleanAnswer(answer: string): string {
  const { html, textLength } = sanitizeRichText(answer);
  if (!textLength) throw new BadRequestException("answer: write an answer");
  // Sanitising adds to each link, so the stored form is measured as well.
  if (textLength > HELP_ANSWER_TEXT_MAX_LENGTH || html.length > HELP_ANSWER_HTML_MAX_LENGTH) {
    throw new BadRequestException(`answer: keep it to ${HELP_ANSWER_TEXT_MAX_LENGTH} characters`);
  }
  return html;
}
