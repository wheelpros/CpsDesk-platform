import { describe, expect, it, vi } from "vitest";
import { fileJobs, saveWork, type FileJob } from "./save-work";
import { scheduleBody } from "./schedule";

const now = scheduleBody({ date: "", time: "" }, "publish");
const draft = scheduleBody({ date: "", time: "" }, "draft");

function setUp({ isNew = true } = {}) {
  const calls: string[] = [];
  const say = (schedule: typeof now) => (schedule.keepDraft ? "draft" : "publish");
  const api = {
    create: vi.fn(async (schedule: typeof now) => {
      calls.push(`create ${say(schedule)}`);
      return { id: "p1", isNew };
    }),
    update: vi.fn(async (_id: string, schedule: typeof now) => {
      calls.push(`update ${say(schedule)}`);
    }),
  };
  const file = (name: string, { fails = false, clientSees = true } = {}): FileJob => ({
    name,
    clientSees,
    send: async () => {
      calls.push(`file ${name}`);
      if (fails) throw new Error("offline");
    },
  });
  return { calls, api, file, base: { api, saveKey: "k1", ask: null, own: null } };
}

describe("saving a post or phase", () => {
  it("sends the files before the client can see it", async () => {
    const { calls, file, base } = setUp();
    const saved = await saveWork({ ...base, schedule: now, held: draft, files: [file("a.png")] });
    expect(calls).toEqual(["create draft", "file a.png", "update publish"]);
    expect(saved).toMatchObject({ failedFiles: [], isHeldBack: false, askedApproval: null });
  });

  it("doesn't publish or ask the client while one of their files is missing", async () => {
    const { calls, file, base } = setUp();
    const ask = vi.fn();
    const files = [file("a.png", { fails: true }), file("b.png")];
    const saved = await saveWork({ ...base, ask, schedule: now, held: draft, files });
    expect(calls).toEqual(["create draft", "file a.png", "file b.png"]);
    expect(ask).not.toHaveBeenCalled();
    expect(saved).toMatchObject({
      failedFiles: ["a.png"],
      isHeldBack: true,
      askedApproval: false,
    });
  });

  it("publishes without a file only the team would have seen", async () => {
    const { calls, file, base } = setUp();
    const files = [file("notes.pdf", { fails: true, clientSees: false })];
    const saved = await saveWork({ ...base, schedule: now, held: draft, files });
    expect(calls.at(-1)).toBe("update publish");
    expect(saved).toMatchObject({ failedFiles: ["notes.pdf"], isHeldBack: false });
  });

  it("sends what was typed since when an earlier try had already made it", async () => {
    const { api, base } = setUp({ isNew: false });
    await saveWork({ ...base, schedule: now, held: null, files: [] });
    expect(api.update).toHaveBeenCalledExactlyOnceWith("p1", now, { version: 1, saveKey: "k1" });
  });

  it("keeps the work when publishing it fails, and says so", async () => {
    const { api, file, base } = setUp();
    api.update.mockRejectedValueOnce(new Error("offline"));
    const saved = await saveWork({ ...base, schedule: now, held: draft, files: [file("a.png")] });
    expect(saved).toMatchObject({ id: "p1", failedFiles: [], isHeldBack: true });
  });

  it("saves the editor's own part last, and says when it didn't go through", async () => {
    const { calls, file, base } = setUp();
    const own = vi.fn(async () => {
      calls.push("own");
    });
    const work = { ...base, own, schedule: now, held: draft, files: [file("a.png")] };
    expect(await saveWork(work)).toMatchObject({ isOwnPartLeft: false });
    expect(calls.at(-1)).toBe("own");
    own.mockRejectedValueOnce(new Error("offline"));
    expect(await saveWork(work)).toMatchObject({ id: "p1", isOwnPartLeft: true });
  });

  it("fails as a whole when the words themselves weren't saved", async () => {
    const { api, base } = setUp();
    api.create.mockRejectedValueOnce(new Error("offline"));
    await expect(saveWork({ ...base, schedule: now, held: null, files: [] })).rejects.toThrow();
  });
});

describe("the files of one kind", () => {
  it("names a file being taken off by its own name", () => {
    const kind = {
      clientSees: true,
      saved: [{ id: "f1", name: "brief.pdf" }],
      add: vi.fn(),
      remove: vi.fn(),
    };
    expect(fileJobs({ add: [], remove: ["f1"] }, kind).map(({ name }) => name)).toEqual([
      "brief.pdf",
    ]);
  });
});
