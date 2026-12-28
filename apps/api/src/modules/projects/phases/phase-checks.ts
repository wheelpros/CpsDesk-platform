import { BadRequestException } from "@nestjs/common";
import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  type CreatePhase,
  type UpdatePhase,
} from "@cpsdesk/contracts";
import { sanitizeRichText } from "../../../core/html/rich-text";
import type { PhaseValues } from "./phase-writes.repository";

/** The description as it is stored: only the allowed markup, and no longer than a reader should see. */
export function cleanDescription(html: string): string {
  const description = sanitizeRichText(html);
  if (description.textLength > PHASE_DESCRIPTION_TEXT_MAX_LENGTH) {
    throw new BadRequestException(
      `description: keep it to ${PHASE_DESCRIPTION_TEXT_MAX_LENGTH} characters`,
    );
  }
  return description.html;
}

/** What a create or update stores: the description cleaned, and published once it has a date, unless it stays a draft. */
export function phaseValuesOf(input: CreatePhase | UpdatePhase): PhaseValues {
  return {
    title: input.title,
    link: input.link,
    description: cleanDescription(input.description),
    date: input.date,
    time: input.time,
    dueDate: input.dueDate,
    priority: input.priority,
    notes: input.notes,
    status: !input.keepDraft && (input.publishNow || input.date) ? "published" : "draft",
  };
}
