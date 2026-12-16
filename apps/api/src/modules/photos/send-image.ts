import type { FastifyReply } from "fastify";

interface StoredImage {
  content: Buffer;
  contentType: string;
  sha256: string;
}

/** Cached for good: the URL changes with the image (?v= is its hash). */
export function sendImage(reply: FastifyReply, image: StoredImage): Buffer {
  void reply
    .header("content-type", image.contentType)
    .header("cache-control", "private, max-age=31536000, immutable")
    .header("etag", `"${image.sha256}"`)
    .header("content-security-policy", "default-src 'none'; sandbox");
  return image.content;
}
