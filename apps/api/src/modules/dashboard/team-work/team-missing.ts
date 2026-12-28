interface Part<Input extends string> {
  userId: string;
  missing: readonly Input[];
}

/** What a task still waits for, in the form's order: from its whole team, or from the one person picked. */
export function missingFrom<Input extends string>(
  all: readonly Input[],
  team: readonly Part<Input>[],
  person: string | undefined,
): Input[] {
  const parts = team.filter((part) => !person || part.userId === person);
  return all.filter((input) => parts.some((part) => part.missing.includes(input)));
}
