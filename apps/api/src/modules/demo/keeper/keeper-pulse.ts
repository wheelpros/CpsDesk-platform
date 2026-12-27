import { createServer } from "node:http";

/** Longer than the slowest copy takes to make. */
const STALE_AFTER_MS = 3 * 60_000;

/**
 * Answers the image's health check, and nothing else. The keeper's own API
 * has none of a copy's limits, so it must never be the one listening.
 */
export class KeeperPulse {
  private lastBeat = Date.now();

  beat(): void {
    this.lastBeat = Date.now();
  }

  get isAlive(): boolean {
    return Date.now() - this.lastBeat < STALE_AFTER_MS;
  }

  listen(port: number): Promise<void> {
    const server = createServer((_request, response) => {
      response.writeHead(this.isAlive ? 200 : 503).end();
    });
    return new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "0.0.0.0", resolve);
    });
  }
}
