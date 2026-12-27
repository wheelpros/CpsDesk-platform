/**
 * Wraps a typed value (a name, an email) in Unicode isolates, so it keeps its
 * own direction inside a translated sentence. For plain strings such as toasts
 * and dialog text, where a <bdi> can't go.
 */
export const isolate = (value: string) => `⁨${value}⁩`;

const ARABIC = /\p{Script=Arabic}/u;

/**
 * Chrome reads an empty dir="auto" field as LTR. A blank placeholder lets
 * styles/base.css see the field is empty (`:placeholder-shown`) and keep the caret
 * on the page's reading side until something is typed.
 *
 * A placeholder takes the field's direction, so Arabic help in an always-Latin
 * field (dir="ltr") is isolated, or its punctuation and numbers land out of order.
 */
export function placeholderFor(dir: string | undefined, placeholder: string | undefined) {
  if (placeholder === undefined) return dir === "auto" ? " " : undefined;
  return dir === "ltr" && ARABIC.test(placeholder) ? isolate(placeholder) : placeholder;
}
