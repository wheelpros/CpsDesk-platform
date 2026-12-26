import { BadRequestException } from "@nestjs/common";
import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  type CreatePhase,
  type UpdatePhase,
} from "@cpsdesk/contracts";
import { sanitizeRichText } from "../../../core/html/rich-text";
import type { PhaseValues } from "./phase-writes.repository";

/** What a create or update stores: the description cleaned, and published once it has a date, unless it stays a draft. */
export function phaseValuesOf(input: CreatePhase | UpdatePhase): PhaseValues {
  const description = sanitizeRichText(input.description);
  if (description.textLength > PHASE_DESCRIPTION_TEXT_MAX_LENGTH) {
    throw new BadRequestException(
      `description: keep it to ${PHASE_DESCRIPTION_TEXT_MAX_LENGTH} characters`,
    );
  }
  return {
    title: input.title,
    link: input.link,
    description: description.html,
    date: input.date,
    time: input.time,
    dueDate: input.dueDate,
    priority: input.priority,
    notes: input.notes,
    status: !input.keepDraft && (input.publishNow || input.date) ? "published" : "draft",
  };
}
