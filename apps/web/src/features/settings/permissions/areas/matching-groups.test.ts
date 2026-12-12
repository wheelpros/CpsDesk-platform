import { describe, expect, it } from "vitest";
import { groupByArea } from "../permission-groups";
import { matchingGroups } from "./matching-groups";

const rows = [
  { permission: "pages.projects" },
  { permission: "projects.create" },
  { permission: "clients.edit" },
];
const groups = groupByArea(rows, { withDirector: false });
const labels: Record<string, string> = {
  "pages.projects": "Open Projects",
  "projects.create": "Create projects",
  "clients.edit": "Edit client details",
};
const labelOf = (permission: string) => labels[permission]!;

describe("matchingGroups", () => {
  it("keeps every area while the search is empty", () => {
    expect(matchingGroups(groups, "  ", labelOf)).toEqual(groups);
  });

  it("keeps matching permissions in any case and drops areas left empty", () => {
    const found = matchingGroups(groups, "CREATE", labelOf);
    expect(found.map((group) => group.area)).toEqual(["projects"]);
    expect(found[0]!.rows.map((row) => row.permission)).toEqual(["projects.create"]);
  });
});
