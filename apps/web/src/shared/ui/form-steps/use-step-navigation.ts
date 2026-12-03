import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { stepsPassed, stepsWithErrors } from "./steps";

interface StepNavigationOptions<V extends FieldValues, S extends string> {
  form: UseFormReturn<V>;
  steps: readonly S[];
  fieldsOf: Record<S, readonly Path<V>[]>;
  step: S;
  onStep: (step: S) => void;
}

/**
 * Going back is free; moving on checks each step left behind and stops on
 * the first one with a field to fix. A failed save opens the first step
 * holding a failed field.
 */
export function useStepNavigation<V extends FieldValues, S extends string>({
  form,
  steps,
  fieldsOf,
  step,
  onStep,
}: StepNavigationOptions<V, S>) {
  const errorsOf = (errors: object) =>
    stepsWithErrors(steps, fieldsOf, errors as Partial<Record<Path<V>, unknown>>);

  const goTo = async (target: S) => {
    for (const passed of stepsPassed(steps, step, target)) {
      const valid = await form.trigger([...fieldsOf[passed]], { shouldFocus: true });
      if (!valid) return onStep(passed);
    }
    onStep(target);
  };

  const openFirstFailed = (errors: object) => {
    const [first] = errorsOf(errors);
    if (first) onStep(first);
  };

  return {
    failed: errorsOf(form.formState.errors),
    goTo: (target: S) => void goTo(target),
    openFirstFailed,
  };
}
