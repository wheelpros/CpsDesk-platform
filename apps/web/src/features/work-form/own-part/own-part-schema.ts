import {
  ASSIGNMENT_STATUSES,
  WORK_NOTE_MAX_LENGTH,
  type AssignmentStatus,
  type Rewritten,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { fieldsFromEstimate } from "@/shared/estimates/estimate-duration";
import {
  estimateForm,
  estimateProblem,
  estimateToSave,
  type EstimatedWork,
} from "@/shared/estimates/own-estimate";
import { linkField, richTextLength } from "../model/rules";

/** What a post and a phase both have in words: its text for the client, and its link. */
export interface OwnTexts {
  text: string;
  link: string | null;
}

/** Someone's part as it was saved. */
export interface OwnWork extends EstimatedWork {
  workNote: string | null;
}

export interface TextLimits {
  textMax: number;
  linkMax: number;
}

/** The form a teammate fills in, the same for a post and a phase. */
export const ownPartForm = (part: EstimatedWork, { textMax, linkMax }: TextLimits) =>
  z
    .object({
      text: z.string().refine((html) => richTextLength(html) <= textMax, "shared.tooLong"),
      link: linkField(linkMax),
      status: z.enum(ASSIGNMENT_STATUSES),
      estimate: estimateForm,
      workNote: z.string().max(WORK_NOTE_MAX_LENGTH, "shared.tooLong"),
    })
    .superRefine(({ status, estimate }, context) => {
      const message = estimateProblem(part, status, estimate);
      if (message) context.addIssue({ code: "custom", path: ["estimate"], message });
    });
export type OwnPartValues = z.infer<ReturnType<typeof ownPartForm>>;

export const ownPartValuesOf = (part: OwnWork, { text, link }: OwnTexts): OwnPartValues => ({
  text,
  link: link ?? "",
  status: part.status,
  estimate: fieldsFromEstimate(part.estimateMinutes),
  workNote: part.workNote ?? "",
});

/** How someone's part is going, as it is sent. */
export interface OwnWorkBody {
  status: AssignmentStatus;
  estimateMinutes?: number;
  workNote: string;
}

/** The work always, and each text only where it is theirs and they changed it. */
export interface OwnPartBody extends OwnWorkBody {
  text?: Rewritten<string>;
  link?: Rewritten<string | null>;
}

interface OwnPartBodyOptions {
  part: EstimatedWork;
  /** The texts as the form opened with them. */
  opened: OwnTexts;
  /** Which texts are theirs to write now. */
  gives: Record<keyof OwnTexts, boolean>;
}

export function ownPartBodyOf(
  values: OwnPartValues,
  { part, opened, gives }: OwnPartBodyOptions,
): OwnPartBody {
  const link = values.link.trim() || null;
  return {
    status: values.status,
    estimateMinutes: estimateToSave(part, values.status, values.estimate),
    workNote: values.workNote,
    ...(gives.text &&
      values.text !== opened.text && { text: { from: opened.text, to: values.text } }),
    ...(gives.link && link !== opened.link && { link: { from: opened.link, to: link } }),
  };
}
