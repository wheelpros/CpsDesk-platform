import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { get } from "node:https";
import type { IncomingMessage } from "node:http";
import { publicAddress } from "./public-address";

export function requireHttps(url: URL) {
  if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname)
    throw new Error("Unsafe destination");
}

async function destination(host: string, signal: AbortSignal) {
  if (isIP(host)) {
    if (!publicAddress(host)) throw new Error("Unsafe destination");
    return host;
  }
  const addresses = await new Promise<Awaited<ReturnType<typeof resolveAll>>>((resolve, reject) => {
    const cancel = () => reject(new Error("DNS timeout"));
    signal.addEventListener("abort", cancel, { once: true });
    resolveAll(host)
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", cancel));
  });
  if (!addresses.length || addresses.some((entry) => !publicAddress(entry.address)))
    throw new Error("Unsafe destination");
  return (addresses.find((entry) => entry.family === 4) ?? addresses[0]!).address;
}

const resolveAll = (host: string) => lookup(host, { all: true });

/** One hop only. No pooled sockets, cookies, authorization headers or second DNS lookup. */
export async function publicGet<T>(
  url: URL,
  accept: string,
  signal: AbortSignal,
  read: (response: IncomingMessage) => Promise<T>,
) {
  requireHttps(url);
  signal.throwIfAborted();
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const address = await destination(host, signal);
  signal.throwIfAborted();
  const request = get({
    hostname: address,
    port: 443,
    servername: isIP(host) ? "" : host,
    path: url.pathname + url.search,
    headers: { host: url.host, accept },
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
    return await read(response);
  } finally {
    request.destroy();
  }
}
