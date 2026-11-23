import {
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import type { MultipartFile } from "@fastify/multipart";
import type { ApiRequest } from "../http/api-request";

export interface Upload {
  bytes: Buffer;
  /** As the browser named it; only ever shown, never trusted for the type. */
  name: string;
}

/** Reads the one file a multipart/form-data body carries under `field`, up to maxBytes. */
export async function readUpload(
  request: ApiRequest,
  field: string,
  maxBytes: number,
): Promise<Upload> {
  if (!request.isMultipart()) throw new UnsupportedMediaTypeException("Send the file as a form");
  const file: MultipartFile | undefined = await request.file({
    limits: { fileSize: maxBytes, files: 1, fields: 0 },
  });
  if (!file || file.fieldname !== field) throw new BadRequestException(`${field}: missing`);
  const tooLarge = () =>
    new PayloadTooLargeException(`Files can be up to ${Math.round(maxBytes / 1024 / 1024)} MB`);
  const bytes = await file.toBuffer().catch(() => {
    throw tooLarge();
  });
  if (file.file.truncated) throw tooLarge();
  if (!bytes.length) throw new BadRequestException(`${field}: empty`);
  return { bytes, name: file.filename };
}
