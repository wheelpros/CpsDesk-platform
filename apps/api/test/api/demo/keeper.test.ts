import { agencyRows } from "@cpsdesk/db/testing";
import { Logger } from "@nestjs/common";
import { Logger as PinoLogger } from "nestjs-pino";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { keeperConfig } from "../../../src/modules/demo/keeper/keeper-app";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { daysFromNow, startDemoSite, type DemoSite } from "./support/demo-site";

const COPY = "demo-x7k2m9qa";
let site: DemoSite;
let mainBefore: Record<string, string>;

const filesOf = (agencyId: string) =>
  [...(site.store as MemoryObjectStore).objects.keys()].filter((key) => key.includes(agencyId));
const storeIsDown = () =>
  vi
    .spyOn(site.store as MemoryObjectStore, "put")
    .mockRejectedValue(new Error("the store is down"));
/** The main demo's rows, apart from its links, which the keeper does write to. */
const mainRows = async () => {
  const rows = await agencyRows(site.owner, site.mainId);
  delete rows.demo_links;
  return rows;
};

beforeAll(async () => {
  site = await startDemoSite();
  mainBefore = await mainRows();
  await site.addLink(COPY);
  await site.keeper.work();
}, 240_000);

afterAll(async () => {
  await site?.close();
});

describe("the demo keeper", () => {
  let copyId: string;

  it("fills a waiting link's copy, files included", async () => {
    const link = await site.linkOf(COPY);
    expect(link).toMatchObject({ readyAt: expect.any(Date), failedAt: null });
    copyId = link!.copyAgencyId!;
    expect(Object.keys(await agencyRows(site.owner, copyId))).toEqual(
      expect.arrayContaining([
        "content_posts",
        "forms",
        "chats",
        "library_files",
        "activity_reports",
      ]),
    );
    expect(filesOf(copyId).length).toBeGreaterThan(20);
    expect(await mainRows()).toEqual(mainBefore);
  });

  it("keeps an ended copy for a week, then removes every row and file", async () => {
    await site.changeLink(COPY, { endsAt: daysFromNow(-6) });
    await site.keeper.work();
    expect(await site.linkOf(COPY)).toMatchObject({ copyAgencyId: copyId });

    await site.changeLink(COPY, { endsAt: daysFromNow(-8) });
    await site.keeper.work();
    expect(await agencyRows(site.owner, copyId)).toEqual({});
    expect(filesOf(copyId)).toEqual([]);
    expect(await site.linkOf(COPY)).toMatchObject({ copyAgencyId: null });
    expect(await mainRows()).toEqual(mainBefore);
  });

  it("forgets a visitor whose link was deleted", async () => {
    await site.changeLink(COPY, { deleteRequestedAt: new Date() });
    await site.keeper.work();
    expect(await site.linkOf(COPY)).toBeUndefined();
  });

  it("tries again after a moment's trouble, and leaves nothing of the first try", async () => {
    await site.addLink("demo-second00");
    const put = storeIsDown();
    await site.keeper.work();
    put.mockRestore();
    const halfMade = await site.linkOf("demo-second00");
    expect(halfMade).toMatchObject({ readyAt: null, failedAt: null });

    await site.keeper.work();
    const made = await site.linkOf("demo-second00");
    expect(made).toMatchObject({ readyAt: expect.any(Date), failedAt: null });
    expect(made!.copyAgencyId).not.toBe(halfMade!.copyAgencyId);
    expect(await agencyRows(site.owner, halfMade!.copyAgencyId!)).toEqual({});
  }, 120_000);

  it("gives up on a copy after three tries and leaves nothing of it", async () => {
    await site.addLink("demo-unlucky0");
    const put = storeIsDown();
    await site.keeper.work();
    await site.keeper.work();
    expect(await site.linkOf("demo-unlucky0")).toMatchObject({ failedAt: null });
    await site.keeper.work();
    put.mockRestore();
    const failed = await site.linkOf("demo-unlucky0");
    expect(failed).toMatchObject({ readyAt: null, failedAt: expect.any(Date) });

    await site.keeper.work();
    expect(await site.linkOf("demo-unlucky0")).toMatchObject({ copyAgencyId: null });
    expect(await agencyRows(site.owner, failed!.copyAgencyId!)).toEqual({});
  }, 120_000);
});

it("won't delete an agency that isn't a copy, whatever a link says", async () => {
  const before = await mainRows();
  await site.addLink("demo-wrong000", {
    copyAgencyId: site.mainId,
    readyAt: new Date(),
    deleteRequestedAt: new Date(),
  });
  await site.keeper.work();
  expect(await mainRows()).toEqual(before);
  expect(await site.linkOf("demo-wrong000")).toMatchObject({ copyAgencyId: site.mainId });
});

it("prints what it logs, though its API never listens", () => {
  const printed = vi.spyOn(site.keeperApp.get(PinoLogger), "log");
  new Logger("DemoKeeper").log("Looking after the private demos");
  expect(printed).toHaveBeenCalledWith("Looking after the private demos", "DemoKeeper");
});

it("only starts where private demos are switched on", () => {
  expect(() => keeperConfig({ ...site.config, DEMO_LINKS: false })).toThrow(/DEMO_LINKS is off/);
  expect(keeperConfig({ ...site.config, REDIS_URL: "redis://shared" })).toMatchObject({
    REDIS_URL: undefined,
    MCP_PILOT: false,
  });
});
