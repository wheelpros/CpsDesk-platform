import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import type { MultipartFile } from "@fastify/multipart";
import type { ApiRequest } from "../http/api-request";

/** An upload waiting on disk, so its type can be read before anything is kept. */
export interface SpooledUpload {
  path: string;
  /** As the browser named it; only ever shown, never trusted for the type. */
  name: string;
  sizeBytes: number;
  sha256: string;
}

interface SpoolOptions {
  field: string;
  maxBytes: number;
}

/**
 * Streams the one file of a multipart/form-data body to a temporary file and
 * hands it over together with the text fields sent before it. The temporary
 * file is gone once `use` is done, whichever way it ends.
 */
export async function withSpooledUpload<T>(
  request: ApiRequest,
  { field, maxBytes }: SpoolOptions,
  use: (upload: SpooledUpload, fields: Record<string, string>) => Promise<T>,
): Promise<T> {
  if (!request.isMultipart()) throw new UnsupportedMediaTypeException("Send the file as a form");
  const part = await request.file({ limits: { fileSize: maxBytes, files: 1, fields: 5 } });
  if (!part || part.fieldname !== field) {
    part?.file.resume();
    throw new BadRequestException(`${field}: missing`);
  }
  const path = join(tmpdir(), `cpsdesk-${randomUUID()}`);
  try {
    const { sizeBytes, sha256 } = await spool(part, path);
    if (part.file.truncated) {
      throw new PayloadTooLargeException(
        `Files can be up to ${Math.round(maxBytes / 1024 / 1024)} MB`,
      );
    }
    if (!sizeBytes) throw new BadRequestException(`${field}: empty`);
    return await use({ path, name: part.filename, sizeBytes, sha256 }, textFields(part));
  } finally {
    await rm(path, { force: true });
  }
}

async function spool(part: MultipartFile, path: string) {
  const hash = createHash("sha256");
  let sizeBytes = 0;
  const measure = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      hash.update(chunk);
      sizeBytes += chunk.length;
      done(null, chunk);
    },
  });
  await pipeline(part.file, measure, createWriteStream(path));
  return { sizeBytes, sha256: hash.digest("hex") };
}

function textFields(part: MultipartFile): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const [name, value] of Object.entries(part.fields)) {
    if (value && !Array.isArray(value) && value.type === "field") {
      fields[name] = String(value.value);
    }
  }
  return fields;
}
