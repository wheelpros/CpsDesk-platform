import { BadRequestException } from "@nestjs/common";
import type { ZodType } from "zod";

/** What an upload says about its file: JSON in the form's "options" field, sent before the file. */
export function uploadOptions<T>(schema: ZodType<T>, json: string | undefined): T {
  const parsed = schema.safeParse(parseJson(json));
  if (!parsed.success) throw new BadRequestException("options: missing or malformed");
  return parsed.data;
}

function parseJson(json: string | undefined): unknown {
  try {
    return JSON.parse(json ?? "");
  } catch {
    return null;
  }
}
