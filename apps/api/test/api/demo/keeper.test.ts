import { agencyRows } from "@cpsdesk/db/testing";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { StorageService } from "../../../src/core/storage/storage.service";
import { keeperConfig } from "../../../src/modules/demo/keeper/start-keeper";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { daysFromNow, startDemoSite, type DemoSite } from "./support/demo-site";

const COPY = "demo-x7k2m9qa";
let site: DemoSite;
let mainBefore: Record<string, string>;

const filesOf = (agencyId: string) =>
  [...(site.store as MemoryObjectStore).objects.keys()].filter((key) => key.includes(agencyId));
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

  it("marks a copy it couldn't make as failed and leaves nothing of it", async () => {
    const removed: string[] = [];
    await site.addLink("demo-unlucky0", { businessType: "marketing_agency" });
    const put = vi
      .spyOn(site.store as MemoryObjectStore, "put")
      .mockRejectedValue(new Error("the store is down"));
    vi.spyOn(StorageService.prototype, "removeAgency").mockImplementationOnce(async (id) => {
      removed.push(id);
    });
    await site.keeper.work();
    put.mockRestore();
    expect(await site.linkOf("demo-unlucky0")).toMatchObject({
      readyAt: null,
      failedAt: expect.any(Date),
    });

    await site.keeper.work();
    expect(await site.linkOf("demo-unlucky0")).toMatchObject({ copyAgencyId: null });
    expect(removed).toHaveLength(1);
    expect(await agencyRows(site.owner, removed[0]!)).toEqual({});
  });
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

it("only starts where private demos are switched on", () => {
  expect(() => keeperConfig({ ...site.config, DEMO_LINKS: false })).toThrow(/DEMO_LINKS is off/);
  expect(keeperConfig({ ...site.config, REDIS_URL: "redis://shared" })).toMatchObject({
    REDIS_URL: undefined,
    MCP_PILOT: false,
  });
});
