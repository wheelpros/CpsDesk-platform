import type { ContractBlank } from "@cpsdesk/contracts";
import { useState } from "react";
import { nextStep } from "@/shared/ui/form-steps/steps";
import type { ContractPlace } from "../parts/contract-place";
import { blanksByStep, CONTRACT_STEPS, stepOf, type ContractStep } from "./contract-steps";
import { useMarkedBlanks } from "./use-marked-blanks";

interface ContractStepsOptions {
  step: ContractStep;
  onStep: (step: ContractStep) => void;
  blanks: readonly ContractBlank[];
}

/**
 * Moving between the questions. Someone sent back from the last one only meets
 * those that still miss an answer, and then the last one again.
 */
export function useContractSteps({ step, onStep, blanks }: ContractStepsOptions) {
  const marks = useMarkedBlanks(step, blanks);
  const [isFinishing, setFinishing] = useState(false);
  const left = blanksByStep(blanks);
  const unfinished = left.map((each) => each.step);
  const ahead = isFinishing
    ? CONTRACT_STEPS.filter((each) => [step, ...unfinished, "send"].includes(each))
    : CONTRACT_STEPS;

  function show(shown: ContractStep) {
    marks.clear();
    onStep(shown);
  }

  function skip() {
    const next = nextStep(ahead, step);
    if (next) show(next);
  }

  function openPlace(place: ContractPlace) {
    if (step === "send") setFinishing(true);
    marks.goTo(place);
    onStep(stepOf(place));
  }

  return {
    ...marks,
    unfinished,
    /** Opens a question the person picked, and goes on from there in order. */
    goTo: (picked: ContractStep) => {
      setFinishing(false);
      show(picked);
    },
    /** Opens the question where this place is written, at the place itself. */
    openPlace,
    openFirstBlank: () => {
      if (left[0]) openPlace(left[0].first);
    },
    /** Goes on, unless something is missing here: that is marked first. */
    moveOn: () => {
      if (!marks.markHere()) skip();
    },
    skip,
  };
}
