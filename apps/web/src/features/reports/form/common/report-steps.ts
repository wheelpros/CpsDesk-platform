/** Someone's own report is filled in as it is written; a request ends with a last look. */
export const OWN_STEPS = ["details", "activities", "endOfDay"] as const;
export type OwnStep = (typeof OWN_STEPS)[number];

export const REQUEST_STEPS = ["details", "activities", "preview"] as const;
export type RequestStep = (typeof REQUEST_STEPS)[number];

/** Every step the address may name. */
export const REPORT_FORM_STEPS = ["details", "activities", "endOfDay", "preview"] as const;
export type ReportFormStep = (typeof REPORT_FORM_STEPS)[number];

/** The step in the address, or the first one when this form doesn't have it. */
export const stepIn = <S extends ReportFormStep>(
  steps: readonly S[],
  step: ReportFormStep | undefined,
): S => steps.find((known) => known === step) ?? steps[0]!;
