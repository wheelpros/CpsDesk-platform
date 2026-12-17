import { createHash } from "node:crypto";
import type { WebpImage } from "../../../core/storage/image/reencode-image";
import type { Change } from "./change";
import { isIdField, type RecordFacts, type RecordNames } from "./record-names";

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
  const name = typeof value === "string" && isIdField(field) ? names[value.toLowerCase()] : null;
  return name ? quote(name) + " (" + quote(value) + ")" : quote(value);
}

function quote(value: unknown) {
  return JSON.stringify(value).replace(
    /[\u2028-\u202e\u2066-\u2069]/g,
    (c) => "\\u" + c.charCodeAt(0).toString(16),
  );
}

export function withPicture(args: Record<string, unknown>, image?: WebpImage) {
  if (!image) return args;
  return { ...args, imageSha256: createHash("sha256").update(image.content).digest("hex") };
}

export function summaryOf(
  tool: Change,
  args: Record<string, unknown>,
  names: RecordNames,
  about?: RecordFacts,
) {
  // Sorted, because stored JSON doesn't keep the order of its fields.
  const currentRecord = about && Object.fromEntries(Object.entries(about).sort());
  return tool.title + display(about ? { ...args, currentRecord } : args, "", names);
}
