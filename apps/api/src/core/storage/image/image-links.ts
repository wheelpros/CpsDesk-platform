import {
  Injectable,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import type { IncomingMessage } from "node:http";
import { publicGet, requireHttps } from "../../http/public-https";
import { directImageUrl } from "./share-link";
import type { WebpImage } from "./reencode-image";

const redirects = new Set([301, 302, 303, 307, 308]);
const accept = "image/jpeg, image/png, image/webp";

async function read(response: IncomingMessage, base: URL, limit: number) {
  const { statusCode, headers } = response;
  if (statusCode && redirects.has(statusCode) && headers.location) {
    const next = new URL(headers.location, base);
    requireHttps(next);
    return next;
  }
  if (statusCode !== 200 || headers["content-encoding"]) throw new Error("Image unavailable");
  if (Number(headers["content-length"]) > limit) throw new PayloadTooLargeException();
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of response) {
    bytes += chunk.length;
    if (bytes > limit) throw new PayloadTooLargeException();
    chunks.push(chunk);
  }
  if (!bytes || !response.complete) throw new Error("Incomplete image");
  return Buffer.concat(chunks, bytes);
}

export interface ImageSource {
  url: string;
  limit: number;
  convert: (bytes: Buffer) => Promise<WebpImage>;
}

@Injectable()
export class ImageLinks {
  async prepare(source: ImageSource, parent: AbortSignal): Promise<WebpImage> {
    const signal = AbortSignal.any([parent, AbortSignal.timeout(15_000)]);
    try {
      let url = directImageUrl(source.url);
      for (let hop = 0; hop <= 3; hop++) {
        const result = await publicGet(url, accept, signal, (response) =>
          read(response, url, source.limit),
        );
        signal.throwIfAborted();
        if (result instanceof URL) {
          url = result;
          continue;
        }
        const image = await source.convert(result);
        signal.throwIfAborted();
        return image;
      }
    } catch (error) {
      if (error instanceof PayloadTooLargeException) throw error;
      parent.throwIfAborted();
    }
    // Never reflect a signed path, a provider error, or private network details.
    throw new UnsupportedMediaTypeException("Image unavailable");
  }
}
