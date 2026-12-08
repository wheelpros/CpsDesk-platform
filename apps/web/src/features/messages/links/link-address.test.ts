import { describe, expect, it } from "vitest";
import { linkAddress } from "./link-address";

const id = "0b7c1c5e-31f2-4b6a-9d3c-2f6c1c7b9a10";
const projectId = "5f0c3a1e-8d2b-4c7e-a1f9-6b3d2e1c0a99";
const card = (type: "project" | "phase" | "post" | "form", parent: string | null = null) => ({
  type,
  id,
  projectId: parent,
  title: "Spring launch",
});

describe("linkAddress", () => {
  it("opens a phase inside its project, and nothing when the project is unknown", () => {
    expect(linkAddress(card("phase", projectId), true)).toEqual({
      to: "/projects/$id/phases/$phaseId",
      params: { id: projectId, phaseId: id },
    });
    expect(linkAddress(card("phase"), true)).toBeNull();
  });

  it("sends a client to answer a form and staff to the form in the list", () => {
    expect(linkAddress(card("form"), true)).toMatchObject({ to: "/forms/$id/answer" });
    expect(linkAddress(card("form"), false)).toEqual({ to: "/forms", search: { open: id } });
  });

  it("opens projects and posts on their own pages", () => {
    expect(linkAddress(card("project"), false)).toMatchObject({ to: "/projects/$id" });
    expect(linkAddress(card("post"), true)).toMatchObject({ to: "/content/$id" });
  });
});
