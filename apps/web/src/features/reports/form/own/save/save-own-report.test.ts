import { beforeEach, describe, expect, it, vi } from "vitest";
import { reportsApi } from "../../../reports-api";
import { ownValuesOf } from "../own-report-values";
import { saveOwnReport } from "./save-own-report";

vi.mock("../../../reports-api", () => ({
  reportsApi: { createOwn: vi.fn(), addFile: vi.fn(), removeFile: vi.fn(), send: vi.fn() },
}));
const api = vi.mocked(reportsApi);

const photo = new File(["x"], "photo.png");
const save = {
  idempotencyKey: "key",
  values: { ...ownValuesOf(), title: "Monday" },
  files: { add: [photo], remove: [] },
};

describe("saving someone's own report", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.createOwn.mockResolvedValue({ id: "r1" });
    api.addFile.mockResolvedValue({} as never);
    api.send.mockResolvedValue({} as never);
  });

  it("saves the report, then its files, then sends it", async () => {
    const saved = await saveOwnReport({ ...save, send: true });
    expect(saved).toEqual({ id: "r1", failedFiles: [], sent: true });
    expect(api.addFile).toHaveBeenCalledWith("r1", photo);
    expect(api.addFile.mock.invocationCallOrder[0]).toBeLessThan(
      api.send.mock.invocationCallOrder[0]!,
    );
  });

  it("keeps a draft without sending it", async () => {
    expect(await saveOwnReport({ ...save, send: false })).toMatchObject({ sent: null });
    expect(api.send).not.toHaveBeenCalled();
  });

  it("holds the report back when a file fails", async () => {
    api.addFile.mockRejectedValue(new Error("offline"));
    expect(await saveOwnReport({ ...save, send: true })).toEqual({
      id: "r1",
      failedFiles: ["photo.png"],
      sent: false,
    });
    expect(api.send).not.toHaveBeenCalled();
  });

  it("says when the report was saved but not sent", async () => {
    api.send.mockRejectedValue(new Error("offline"));
    expect(await saveOwnReport({ ...save, send: true })).toMatchObject({ id: "r1", sent: false });
  });
});
