import { MESSAGE_PREVIEW_LENGTH } from "./limits";

/** A message as one short line, for the chat list and for quotes in replies. */
export function messagePreview(body: string): string {
  const line = body.replace(/\s+/g, " ").trim();
  return line.length > MESSAGE_PREVIEW_LENGTH
    ? `${line.slice(0, MESSAGE_PREVIEW_LENGTH - 1)}…`
    : line;
}
