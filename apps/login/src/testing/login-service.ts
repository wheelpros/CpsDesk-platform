import { createServer } from "node:net";
import { hashPortalKey, newPortalKey } from "../portals/portal-key.js";
import { server } from "../server.js";
import { FakeGoogle } from "./fake-google.js";

export interface LoginService {
  url: string;
  google: FakeGoogle;
  /** What each portal's own server would hold. */
  keys: Record<string, string>;
  close: () => Promise<void>;
}

/** The service refuses requests for another address, so its port is picked first. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer().once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });
}

/** A running service with a simulated Google, for portals given as id and address. */
export async function startLoginService(portals: Record<string, string>): Promise<LoginService> {
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const google = new FakeGoogle();
  const keys = Object.fromEntries(Object.keys(portals).map((id) => [id, newPortalKey()]));
  const app = server({
    publicUrl: url,
    google,
    portals: Object.entries(portals).map(([id, origin]) => ({
      id,
      origin,
      keyHash: hashPortalKey(keys[id]!),
    })),
    report: () => undefined,
  });
  await app.listen({ host: "127.0.0.1", port });
  return { url, google, keys, close: () => app.close() };
}
