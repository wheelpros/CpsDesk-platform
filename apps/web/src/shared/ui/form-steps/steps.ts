/* Moving through a form split into ordered steps. */

/** The steps holding a field that failed, in order, so the reader can go straight to them. */
export function stepsWithErrors<S extends string, F extends string>(
  steps: readonly S[],
  fieldsOf: Record<S, readonly F[]>,
  errors: Partial<Record<F, unknown>>,
): S[] {
  return steps.filter((step) => fieldsOf[step].some((field) => errors[field]));
}

/** The steps left behind when moving from one step to a later one; none when going back. */
export const stepsPassed = <S extends string>(steps: readonly S[], from: S, to: S): S[] =>
  steps.slice(steps.indexOf(from), Math.max(steps.indexOf(to), steps.indexOf(from)));

export const nextStep = <S extends string>(steps: readonly S[], step: S): S | null =>
  steps[steps.indexOf(step) + 1] ?? null;

export const previousStep = <S extends string>(steps: readonly S[], step: S): S | null =>
  steps[steps.indexOf(step) - 1] ?? null;
