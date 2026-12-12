export interface UploadFile {
  name: string;
  type: string;
  content: Buffer;
}

/** A multipart/form-data body with one file after any text fields, as a browser's FormData would send it. */
export function multipartFile(
  field: string,
  file: UploadFile,
  fields: Record<string, string> = {},
): { payload: Buffer; contentType: string } {
  const boundary = `----cpsdesk${crypto.randomUUID().replaceAll("-", "")}`;
  const texts = Object.entries(fields)
    .map(
      ([name, value]) =>
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`,
    )
    .join("");
  const head = Buffer.from(
    `${texts}--${boundary}\r\nContent-Disposition: form-data; name="${field}"; filename="${file.name}"\r\n` +
      `Content-Type: ${file.type}\r\n\r\n`,
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return {
    payload: Buffer.concat([head, file.content, tail]),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}
