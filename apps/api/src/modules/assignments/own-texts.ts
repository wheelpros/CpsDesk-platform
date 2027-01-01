import type { InputLock, Rewritten } from "@cpsdesk/contracts";

type Texts<Text extends string> = Readonly<Record<Text, string | null>>;

/**
 * The texts a teammate fills in through a connected app, each beside what it
 * replaces. Null unless every one was given to them, is open and says something
 * new. The repository checks again under its lock.
 */
export function filledTexts<Text extends string>(
  part: { given: readonly string[]; lock: InputLock | null },
  now: Texts<NoInfer<Text>>,
  wanted: Partial<Texts<Text>>,
): Partial<Record<Text, Rewritten<string>>> | null {
  const named = (Object.keys(wanted) as Text[]).filter((text) => wanted[text] !== undefined);
  const isOpen = (text: Text) =>
    part.given.includes(text) && Boolean(wanted[text]) && wanted[text] !== now[text];
  if (part.lock || !named.length || !named.every(isOpen)) return null;
  return Object.fromEntries(
    named.map((text) => [text, { from: now[text], to: wanted[text] }]),
  ) as Partial<Record<Text, Rewritten<string>>>;
}

/** Which of them already held something, for the person to see before they agree. */
export const replacedTexts = (texts: Partial<Record<string, Rewritten<string | null>>>) =>
  Object.keys(texts).filter((text) => texts[text]?.from);
