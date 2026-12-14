const maxBytes = 64 * 1024;

export async function responseBody(response: Response) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, size).toString("utf8");
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("Response limit exceeded");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}
