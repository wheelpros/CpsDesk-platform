import { once } from "node:events";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { text } from "node:stream/consumers";
import { createDemoLinkSchema, type DemoLink, type DemoLinkList } from "@cpsdesk/contracts";
import { newToken } from "../../../../src/core/auth/tokens";

const DAY = 86_400_000;
const LINKS = "/api/demo/links";
/** The real site ignores what it doesn't know. This one refuses it, so nothing extra is ever sent. */
const sentLink = createDemoLinkSchema.strict();

interface Answer {
  status: number;
  body?: unknown;
}

export type DemoSiteDouble = Awaited<ReturnType<typeof startDemoSiteDouble>>;

/** The demo site next door, with what the desk may ask of it. The real one has tests of its own. */
export async function startDemoSiteDouble() {
  const key = newToken();
  const links = new Map<string, DemoLink>();
  let refusal: Answer | undefined;

  const found = (id: string, change: Partial<DemoLink>): Answer => {
    const link = links.get(id);
    if (!link) return { status: 404, body: { error: { code: "not_found", message: "Not found" } } };
    links.set(id, { ...link, ...change });
    return { status: 200, body: links.get(id) };
  };

  const list = (ids: string[] | undefined): DemoLinkList => {
    const items = [...links.values()].filter(({ id }) => !ids || ids.includes(id));
    const { length: total } = items;
    return { items, total, page: 1, pageSize: 10, active: links.size, limit: 20 };
  };

  const answer = async (request: IncomingMessage): Promise<Answer> => {
    if (request.headers.authorization !== `Bearer ${key}`) return { status: 401 };
    if (refusal) return refusal;
    const { pathname, searchParams } = new URL(request.url!, "http://demo.test");
    const [, id = "", action] = pathname.slice(LINKS.length).split("/");
    if (request.method === "GET")
      return { status: 200, body: list(searchParams.get("ids")?.split(",")) };
    if (request.method === "DELETE") return { status: links.delete(id) ? 204 : 404 };

    const body = JSON.parse((await text(request)) || "{}");
    if (action === "extend")
      return found(id, { endsAt: new Date(Date.now() + body.days * DAY).toISOString() });
    if (action === "stop") return found(id, { state: "stopped" });
    const link: DemoLink = {
      ...sentLink.parse(body),
      id: crypto.randomUUID(),
      state: "not_opened",
      endsAt: new Date(Date.now() + 14 * DAY).toISOString(),
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
      canExtend: true,
    };
    links.set(link.id, link);
    return { status: 201, body: { link, url: `${address()}/try/a-code` } };
  };

  const server = createServer((request, response) => {
    void answer(request)
      .catch((): Answer => ({ status: 400 }))
      .then(({ status, body }) => response.writeHead(status).end(body && JSON.stringify(body)));
  });
  const address = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  return {
    key,
    links,
    url: address(),
    /** What it answers from now on, whatever it is asked. Nothing puts it right again. */
    refuse: (status?: number, code = "internal_error") => {
      refusal = status ? { status, body: { error: { code, message: "" } } } : undefined;
    },
    close: async () => {
      server.closeAllConnections();
      server.close();
      await once(server, "close");
    },
  };
}
