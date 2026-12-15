import { request, type IncomingMessage } from "node:http";
import { hostOf } from "./test-app";

export interface EventStream {
  status: number;
  /** The next event the predicate accepts, or a timeout. */
  next<T = Record<string, unknown>>(accept: (event: T) => boolean, timeoutMs?: number): Promise<T>;
  /** Resolves when the server ends the stream. */
  ended: Promise<void>;
  close(): void;
}

/** Opens a server-sent event stream against a listening app, as a browser on that host would. */
export function openEventStream(
  baseUrl: string,
  path: string,
  cookie: string,
  subdomain = "acme",
): Promise<EventStream> {
  return new Promise((resolve, reject) => {
    const req = request(
      `${baseUrl}${path}`,
      { headers: { host: hostOf(subdomain), cookie, accept: "text/event-stream" } },
      (res) => resolve(streamOf(res, () => req.destroy())),
    );
    req.on("error", reject);
    req.end();
  });
}

function streamOf(res: IncomingMessage, destroy: () => void): EventStream {
  const events: unknown[] = [];
  const waiters = new Set<() => void>();
  let buffer = "";
  res.setEncoding("utf8");
  res.on("data", (chunk: string) => {
    buffer += chunk;
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop()!;
    for (const block of blocks) {
      const data = block
        .split("\n")
        .filter((line) => line.startsWith("data: "))
        .map((line) => line.slice(6))
        .join("\n");
      if (data) events.push(JSON.parse(data));
    }
    for (const wake of waiters) wake();
  });
  res.on("error", () => undefined);
  const ended = new Promise<void>((resolve) => res.once("end", resolve));

  return {
    status: res.statusCode ?? 0,
    next<T>(accept: (event: T) => boolean, timeoutMs = 5_000) {
      return new Promise<T>((resolve, reject) => {
        const check = () => {
          const index = events.findIndex((event) => accept(event as T));
          if (index < 0) return;
          const [found] = events.splice(index, 1);
          done();
          resolve(found as T);
        };
        const timer = setTimeout(() => {
          done();
          reject(new Error("no matching event arrived"));
        }, timeoutMs);
        const done = () => {
          clearTimeout(timer);
          waiters.delete(check);
        };
        waiters.add(check);
        check();
      });
    },
    ended,
    close: destroy,
  };
}
