import type { StaffProject } from "@cpsdesk/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { projectsApi } from "../projects-api";
import { emptyProject } from "./project-form-schema";
import { saveProject } from "./save-project";

vi.mock("../projects-api", () => ({
  projectsApi: { create: vi.fn(), update: vi.fn(), setImage: vi.fn(), removeImage: vi.fn() },
}));

const api = vi.mocked(projectsApi);
const values = emptyProject("2026-11-25");
const project = { id: "p1", version: 3 } as StaffProject;
const picture = { file: new File(["x"], "cover.png", { type: "image/png" }) };
const save = { values, idempotencyKey: "key", image: picture };

beforeEach(() => {
  vi.resetAllMocks();
  api.create.mockResolvedValue({ id: "new" });
  api.update.mockResolvedValue({ id: "p1" } as StaffProject);
});

describe("saveProject", () => {
  it("creates a project with its key, then its picture", async () => {
    expect(await saveProject(save)).toEqual({ id: "new", imageFailed: false });
    expect(api.create).toHaveBeenCalledWith({ ...values, idempotencyKey: "key" });
    expect(api.setImage).toHaveBeenCalledWith("new", picture.file);
  });

  it("keeps saved details when the picture fails, and says so", async () => {
    api.setImage.mockRejectedValue(new Error("offline"));
    expect(await saveProject({ ...save, project })).toEqual({ id: "p1", imageFailed: true });
    expect(api.update).toHaveBeenCalledExactlyOnceWith("p1", { ...values, version: 3 });
  });

  it("removes a picture, and leaves it alone when nothing changed", async () => {
    await saveProject({ ...save, project, image: { remove: true } });
    expect(api.removeImage).toHaveBeenCalledWith("p1");
    vi.clearAllMocks();
    await saveProject({ ...save, project, image: null });
    expect(api.setImage).not.toHaveBeenCalled();
    expect(api.removeImage).not.toHaveBeenCalled();
  });

  it("fails when the details fail, and leaves the picture alone", async () => {
    api.update.mockRejectedValue(new Error("stale"));
    await expect(saveProject({ ...save, project })).rejects.toThrow("stale");
    expect(api.setImage).not.toHaveBeenCalled();
  });
});
