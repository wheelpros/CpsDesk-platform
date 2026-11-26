export interface FieldSnapshot {
  value: string;
  selectionStart: number;
  selectionEnd: number;
  /** A box that was never focused reports its caret at 0; dictation then appends. */
  focused: boolean;
  /** The box's maxLength; 0 or less means no limit. */
  maxLength: number;
}

export interface DictatedValue {
  value: string;
  caret: number;
}

const needsSpaceBetween = (left: string, right: string) =>
  left !== "" && right !== "" && !/\s$/.test(left) && !/^\s/.test(right);

/**
 * Fixes where dictation goes when the mic starts: at the caret, replacing any
 * selection, with a space either side where the neighbouring text needs one.
 * The returned function places a transcript there, cut to the box's limit.
 */
export function placeDictation(field: FieldSnapshot): (transcript: string) => DictatedValue {
  const from = field.focused ? field.selectionStart : field.value.length;
  const to = field.focused ? field.selectionEnd : field.value.length;
  const before = field.value.slice(0, from);
  const after = field.value.slice(to);
  const limit = field.maxLength > 0 ? field.maxLength : Number.POSITIVE_INFINITY;

  return (transcript) => {
    const words = transcript.trim();
    const lead = needsSpaceBetween(before, words) ? " " : "";
    const trail = needsSpaceBetween(words, after) ? " " : "";
    const room = limit - before.length - after.length - lead.length - trail.length;
    const text = room > 0 ? lead + words.slice(0, room) + trail : "";
    return { value: before + text + after, caret: before.length + text.length - trail.length };
  };
}
