import { Injectable } from "@nestjs/common";
import { publicGet } from "../../../core/http/public-https";
import type { IncomingMessage } from "node:http";

import { documentProfile } from "./document";
import { freshness } from "./freshness";

const limit = 32 * 1024;
export async function readDocument(response: IncomingMessage) {
  const { headers, statusCode } = response;
  if (
    statusCode !== 200 ||
    headers["content-encoding"] ||
    !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(headers["content-type"] ?? "") ||
    Number(headers["content-length"]) > limit
  )
    throw new Error("Unexpected metadata response");
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of response) {
    bytes += chunk.length;
    if (bytes > limit) throw new Error("Metadata too large");
    chunks.push(chunk);
  }
  const body: unknown = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)),
  );
  return { body, ttl: freshness(headers) };
}

@Injectable()
export class DocumentTransport {
  async retrieve(id: string, signal: AbortSignal) {
    if (!documentProfile(id)) throw new Error("Unapproved metadata source");
    return publicGet(new URL(id), "application/json", signal, readDocument);
  }
}
