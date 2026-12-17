import { Injectable } from "@nestjs/common";
import { lookup } from "node:dns/promises";
import { once } from "node:events";
import { get } from "node:https";
import type { IncomingMessage } from "node:http";

import { publicAddress } from "../../../core/http/public-address";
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
    signal.throwIfAborted();
    const { hostname, pathname } = new URL(id);
    // getaddrinfo cannot be cancelled. Stop waiting at the same deadline as TLS and body I/O.
    const addresses = await Promise.race([
      lookup(hostname, { all: true }),
      once(signal, "abort").then((): never => {
        throw new Error("Metadata timeout");
      }),
    ]);
    signal.throwIfAborted();
    if (!addresses.length || addresses.some((entry) => !publicAddress(entry.address)))
      throw new Error("Unsafe destination");
    // Dial the validated address directly. SNI and certificate verification use the original host.
    const address = addresses.find((entry) => entry.family === 4) ?? addresses[0]!;
    const request = get({
      hostname: address.address,
      port: 443,
      servername: hostname,
      path: pathname,
      headers: { host: hostname, accept: "application/json" },
      rejectUnauthorized: true,
      agent: false,
      signal,
      maxHeaderSize: 16384,
    });
    try {
      const response = await new Promise<IncomingMessage>((resolve, reject) => {
        request.once("error", reject);
        request.once("response", resolve);
      });
      return await readDocument(response);
    } finally {
      request.destroy();
    }
  }
}
