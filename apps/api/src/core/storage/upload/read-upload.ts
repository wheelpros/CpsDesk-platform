import {
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import type { MultipartFile, MultipartValue } from "@fastify/multipart";
import type { ApiRequest } from "../../http/api-request";

export interface Upload {
  bytes: Buffer;
  /** As the browser named it; only ever shown, never trusted for the type. */
  name: string;
}

export interface UploadForm extends Upload {
  /** The text fields sent before the file, by name. */
  fields: Record<string, string>;
}

/** Fields a form may carry beside its file. */
const MAX_FIELDS = 10;

/** Reads the one file a multipart/form-data body carries under `field`, up to maxBytes. */
export async function readUpload(
  request: ApiRequest,
  field: string,
  maxBytes: number,
): Promise<Upload> {
  const { bytes, name } = await readFile(request, field, maxBytes, 0);
  return { bytes, name };
}

/**
 * Like readUpload, for a form with text fields as well. The browser must send
 * them before the file: the body is read only up to the file.
 */
export async function readUploadForm(
  request: ApiRequest,
  field: string,
  maxBytes: number,
): Promise<UploadForm> {
  return readFile(request, field, maxBytes, MAX_FIELDS);
}

async function readFile(
  request: ApiRequest,
  field: string,
  maxBytes: number,
  fields: number,
): Promise<UploadForm> {
  if (!request.isMultipart()) throw new UnsupportedMediaTypeException("Send the file as a form");
  const file: MultipartFile | undefined = await request.file({
    limits: { fileSize: maxBytes, files: 1, fields },
  });
  if (!file || file.fieldname !== field) throw new BadRequestException(`${field}: missing`);
  const tooLarge = () =>
    new PayloadTooLargeException(`Files can be up to ${Math.round(maxBytes / 1024 / 1024)} MB`);
  const bytes = await file.toBuffer().catch(() => {
    throw tooLarge();
  });
  if (file.file.truncated) throw tooLarge();
  if (!bytes.length) throw new BadRequestException(`${field}: empty`);
  return { bytes, name: file.filename, fields: textFieldsOf(file) };
}

function textFieldsOf(file: MultipartFile): Record<string, string> {
  const values = Object.values(file.fields).flat();
  return Object.fromEntries(
    values
      .filter((part): part is MultipartValue<string> => part?.type === "field")
      .map((part) => [part.fieldname, String(part.value)]),
  );
}
