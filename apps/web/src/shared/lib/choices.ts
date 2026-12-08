/** What a checklist needs to know to toggle a choice. */
interface Checklist {
  single: boolean;
  options: readonly string[];
}

/** The choices after picking one, in the order the checklist lists them. */
export function toggleChoice(checklist: Checklist, answer: unknown, option: string): string[] {
  if (checklist.single) return [option];
  const chosen = Array.isArray(answer) ? answer : [];
  return checklist.options.filter((item) =>
    item === option ? !chosen.includes(option) : chosen.includes(item),
  );
}
