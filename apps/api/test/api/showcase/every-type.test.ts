import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_BUSINESS_TYPES } from "@cpsdesk/contracts";
import { sampleSets } from "@cpsdesk/db";
import { startDemoSite, type DemoSite } from "../demo/support/demo-site";
import { ARABIC, PAGES } from "./support/pages";

/*
 * One visitor's copy for each type of company, made by the keeper through the
 * portal's own rules, so a text one of them refuses fails here.
 */
const TYPES = DEMO_BUSINESS_TYPES.map((type, index) => ({ type, address: `demo-type222${index}` }));

let site: DemoSite;

beforeAll(async () => {
  site = await startDemoSite();
}, 120_000);

afterAll(async () => {
  await site?.close();
});

describe("a demo of each type of company", () => {
  it.each(TYPES)(
    "$type fills every page, in the reader's language",
    async ({ type, address }) => {
      const code = await site.addLink(address, { businessType: type });
      await site.keeper.work();
      expect(await site.linkOf(address)).toMatchObject({
        failedAt: null,
        readyAt: expect.any(Date),
      });
      const cookie = await site.visit(code);
      const read = async (url: string, language: string) => {
        const headers = { "accept-language": language };
        const res = await site.ask(address, "GET", url, { cookie, headers });
        expect(res.statusCode, `${url}: ${res.body}`).toBe(200);
        return res.json();
      };

      const { items } = await read("/api/clients", "en");
      const names = items.map((client: { name: string }) => client.name);
      const { clients } = sampleSets[type].texts;
      expect(names).toEqual(expect.arrayContaining([clients.first.name.en, clients.fifth.name.en]));
      expect((await read("/api/projects", "en")).items).toHaveLength(8);
      expect((await read("/api/content", "en")).items).toHaveLength(4);
      expect((await read("/api/library/files", "en")).items).toHaveLength(4);
      expect((await read("/api/contracts", "en")).items).toHaveLength(5);
      expect((await read("/api/inquiries/leads", "en")).items).toHaveLength(3);
      for (const language of ["en", "fr", "de", "es", "it"]) {
        for (const page of PAGES) {
          const body = JSON.stringify(await read(page, language));
          expect(body.match(ARABIC), `${page} in ${language}`).toBeNull();
        }
      }
    },
    120_000,
  );
});
