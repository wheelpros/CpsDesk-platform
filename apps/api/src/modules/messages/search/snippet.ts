const BEFORE = 40;
const AFTER = 100;

/**
 * The words around the first match, on one line, with an ellipsis where the
 * message goes on. The match is found case-insensitively, as the search does.
 */
export function snippetOf(body: string, query: string): string {
  const line = body.replace(/\s+/g, " ").trim();
  const at = line.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
  if (at < 0) return clip(line, 0, AFTER);
  // Start on a whole word, unless the match is close to the beginning.
  const lead =
    at > BEFORE ? `…${line.slice(at - BEFORE, at).replace(/^\S*\s/, "")}` : line.slice(0, at);
  return lead + clip(line, at, query.length + AFTER);
}

function clip(line: string, from: number, length: number): string {
  const to = from + length;
  return line.slice(from, to) + (to < line.length ? "…" : "");
}
