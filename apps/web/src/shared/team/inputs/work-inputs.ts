import type { InputState } from "@cpsdesk/contracts";

/** The inputs of one kind of work, which people can be asked to fill in. */
export interface WorkInputs<Input extends string> {
  /** In the order the form shows them. */
  all: readonly Input[];
  labelOf: (input: Input) => string;
  /** Which of them hold something now. */
  state: InputState<Input>;
}
