import { createHash } from "node:crypto";
import type { WebpImage } from "../../../core/storage/image/reencode-image";
import type { Change } from "./change";
import { isNamedField, type RecordFacts, type RecordNames } from "./record-names";

// Quote text, including embedded newlines and directional overrides. User text cannot
// add apparent fields to the summary or change which fields are confirmed.
function display(value: unknown, indent: string, names: RecordNames, field = ""): string {
  if (Array.isArray(value)) {
    if (!value.length) return "[]";
    return value
      .map(
        (item, index) =>
          "\n" + indent + (index + 1) + ". " + display(item, indent + "  ", names, field),
      )
      .join("");
  }
  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(
        ([key, item]) =>
          "\n" +
          indent +
          key.replace(/[A-Z]/g, (c) => " " + c.toLowerCase()) +
          " = " +
          display(item, indent + "  ", names, key),
      )
      .join("");
  }
  const name = typeof value === "string" && isNamedField(field) ? names[value.toLowerCase()] : null;
  return name ? quote(name) + " (" + quote(value) + ")" : quote(value);
}

export function quote(value: unknown) {
  return JSON.stringify(value).replace(
    /[\u2028-\u202e\u2066-\u2069]/g,
    (c) => "\\u" + c.charCodeAt(0).toString(16),
  );
}

export function withPicture(args: Record<string, unknown>, image?: WebpImage) {
  if (!image) return args;
  return { ...args, imageSha256: createHash("sha256").update(image.content).digest("hex") };
}

// Stored JSON doesn't keep the order of its fields.
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (!value || typeof value !== "object") return value;
  const fields = Object.entries(value).map(([key, item]) => [key, sorted(item)] as const);
  return Object.fromEntries(fields.sort(([a], [b]) => (a < b ? -1 : 1)));
}

export function summaryOf(
  tool: Change,
  args: Record<string, unknown>,
  names: RecordNames,
  about?: RecordFacts,
) {
  const shown = about ? { ...args, currentRecord: sorted(about) } : args;
  return tool.title + display(shown, "", names);
}
