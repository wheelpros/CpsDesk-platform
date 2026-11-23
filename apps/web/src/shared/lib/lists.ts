/** "a, b and c" in English, "a وb وc" in Arabic, so no Latin comma lands in an Arabic sentence. */
export function formatList(items: readonly string[], language: string): string {
  return new Intl.ListFormat(language.startsWith("ar") ? "ar" : "en-GB", {
    type: "conjunction",
  }).format(items);
}
