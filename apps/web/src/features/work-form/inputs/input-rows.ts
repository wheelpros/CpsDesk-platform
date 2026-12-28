import type { WorkInputs } from "@/shared/team/inputs/work-inputs";
import type { TeamMember } from "@/shared/team/team-member";

/** An input someone was given: who fills it in, and whether it holds something yet. */
export interface InputRow<Input extends string = string> {
  input: Input;
  label: string;
  names: string[];
  isAdded: boolean;
}

/** The inputs people were given, in the form's order. What nobody was given has no row. */
export function inputRows<Input extends string>(
  { all, labelOf, state }: WorkInputs<Input>,
  teammates: readonly Pick<TeamMember<Input>, "userId" | "inputs">[],
  people: readonly { id: string; name: string }[],
): InputRow<Input>[] {
  const nameOf = new Map(people.map(({ id, name }) => [id, name]));
  return all.flatMap((input) => {
    const names = teammates
      .filter((member) => member.inputs.includes(input))
      .map((member) => nameOf.get(member.userId) ?? "");
    return names.length ? [{ input, label: labelOf(input), names, isAdded: state[input] }] : [];
  });
}
