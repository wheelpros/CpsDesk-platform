import { createHash } from "node:crypto";
import type { WebpImage } from "../../../core/storage/image/reencode-image";
import type { Change } from "./change";

// Quote text, including embedded newlines and directional overrides. User text cannot
// add apparent fields to the summary or change which fields are confirmed.
function display(value: unknown, indent: string): string {
  if (Array.isArray(value)) {
    if (!value.length) return "[]";
    return value
      .map((item, index) => "\n" + indent + (index + 1) + ". " + display(item, indent + "  "))
      .join("");
  }
  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(
        ([field, item]) =>
          "\n" +
          indent +
          field.replace(/[A-Z]/g, (c) => " " + c.toLowerCase()) +
          " = " +
          display(item, indent + "  "),
      )
      .join("");
  }
  return JSON.stringify(value).replace(
    /[\u2028-\u202e\u2066-\u2069]/g,
    (c) => "\\u" + c.charCodeAt(0).toString(16),
  );
}

export function summaryOf(tool: Change, args: Record<string, unknown>, image?: WebpImage) {
  const fields = image
    ? { ...args, imageSha256: createHash("sha256").update(image.content).digest("hex") }
    : args;
  return tool.title + display(fields, "");
}
