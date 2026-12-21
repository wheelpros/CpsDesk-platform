/** Derive short labels from the public verb phrases without changing protocol names. */
export function toolTitle(name: string) {
  if (name === "whoami") return "Show my account and access";
  return name.charAt(0).toUpperCase() + name.slice(1).replaceAll("_", " ");
}
