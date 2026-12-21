import { lookup } from "node:dns";
import { request } from "node:https";
import { isIP } from "node:net";
import type { Readable } from "node:stream";
import { publicAddress } from "./public-address.js";

interface RemoteResponse {
  status: number;
  type: string;
  body: Readable;
  retry?: string;
}
export type Remote = (
  url: URL,
  signal: AbortSignal,
  post?: { headers: Record<string, string>; body: Buffer },
) => Promise<RemoteResponse>;

// Keep TLS verification on the original name. Validate and pin the very addresses
// returned to this socket, including when DNS changes between requests.
export const send: Remote = async (url, signal, post) => {
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    isIP(url.hostname.replace(/^\[|\]$/g, ""))
  )
    throw Error("Invalid destination");
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        signal,
        agent: false,
        method: post ? "POST" : "GET",
        maxHeaderSize: 16384,
        headers: post?.headers ?? { accept: "application/json" },
        lookup(host, _options, done) {
          lookup(host, { all: true }, (err, addresses) => {
            if (err || !addresses.length || addresses.some((a) => !publicAddress(a.address))) {
              done(err ?? new Error("Invalid address"), "", 4);
              return;
            }
            if (_options.all) {
              done(null, addresses);
              return;
            }
            const a = addresses.find((a) => a.family === 4) ?? addresses[0]!;
            done(null, a.address, a.family);
          });
        },
      },
      (res) => {
        const status = res.statusCode ?? 502;
        if ((status >= 300 && status < 400) || res.headers["content-encoding"]) {
          res.destroy();
          reject(new Error("Unexpected upstream response"));
          return;
        }
        resolve({
          status,
          type: res.headers["content-type"] ?? "",
          body: res,
          retry: res.headers["retry-after"],
        });
      },
    );
    req.once("error", reject);
    req.end(post?.body);
  });
};

export async function readJson(response: RemoteResponse): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(response.type))
      throw Error("Expected JSON");
    for await (const part of response.body) {
      size += Buffer.byteLength(part);
      if (size > 32768) throw Error("Document too large");
      chunks.push(Buffer.from(part));
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally {
    response.body.destroy();
  }
}
