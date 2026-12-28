import { ConflictException, Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import {
  apiErrorSchema,
  demoLinkListSchema,
  demoLinkSchema,
  madeDemoLinkSchema,
  type CreateDemoLink,
  type DemoLink,
  type DemoLinkList,
  type DemoLinksQuery,
  type ExtendDemoLink,
  type MadeDemoLink,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { notFound } from "../../../core/http/not-found";

const TIMEOUT_MS = 10_000;
/** The demo site's own refusals, which the desk's pages have words for. */
const PASSED_ON = new Set(["demo_links_full", "demo_gone"]);

/** The demo site, as its API lets the desk run it. The key never leaves this server. */
@Injectable()
export class DemoSiteClient {
  private readonly logger = new Logger(DemoSiteClient.name);

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  list({ page, ids }: DemoLinksQuery): Promise<DemoLinkList> {
    const query = new URLSearchParams({ page: String(page), ...(ids && { ids: ids.join(",") }) });
    return this.ask(demoLinkListSchema, "GET", `?${query}`);
  }

  async find(id: string): Promise<DemoLink | null> {
    const { items } = await this.list({ page: 1, ids: [id] });
    return items[0] ?? null;
  }

  create(link: CreateDemoLink): Promise<MadeDemoLink> {
    return this.ask(madeDemoLinkSchema, "POST", "", link);
  }

  extend(id: string, more: ExtendDemoLink): Promise<DemoLink> {
    return this.ask(demoLinkSchema, "POST", pathOf(id, "/extend"), more);
  }

  stop(id: string): Promise<DemoLink> {
    return this.ask(demoLinkSchema, "POST", pathOf(id, "/stop"));
  }

  /** False when there was nothing left to delete. */
  async remove(id: string): Promise<boolean> {
    try {
      await this.ask(z.null(), "DELETE", pathOf(id));
      return true;
    } catch (error) {
      if (error instanceof NotFoundException) return false;
      throw error;
    }
  }

  private async ask<T>(
    schema: z.ZodType<T>,
    method: string,
    path: string,
    body?: object,
  ): Promise<T> {
    const { status, answer } = await this.send(method, path, body);
    if (status === 404) throw notFound();
    const reply = schema.safeParse(answer);
    if (status < 300 && reply.success) return reply.data;

    const refusal = apiErrorSchema.safeParse(answer).data?.error;
    if (refusal && PASSED_ON.has(refusal.code)) throw new ConflictException(refusal);
    this.logger.error({ event: "demo_site_refused", method, status });
    throw siteDown();
  }

  private async send(method: string, path: string, body?: object) {
    try {
      const response = await fetch(new URL(`/api/demo/links${path}`, this.config.DEMO_SITE_URL), {
        method,
        headers: {
          authorization: `Bearer ${this.config.DEMO_SITE_KEY}`,
          ...(body && { "content-type": "application/json" }),
        },
        body: body && JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const text = await response.text();
      return { status: response.status, answer: text ? (JSON.parse(text) as unknown) : null };
    } catch {
      this.logger.error({ event: "demo_site_unreachable", method });
      throw siteDown();
    }
  }
}

/** Encoded, so an id can only ever name a link and never lead to another address. */
const pathOf = (id: string, action = "") => `/${encodeURIComponent(id)}${action}`;

/** Not a 5xx: this server is fine, and the page has something to say about it. */
const siteDown = () =>
  new ConflictException({ code: "demo_site_down", message: "The demo site isn't answering" });
