import { describe, expect, it } from "vitest";
import { pageAllowance } from "./page-allowance";

describe("what a visitor's changes on a page count as", () => {
  it.each([
    ["/projects", "projects"],
    ["/projects/new", "projects"],
    ["/projects/5b1f", "phases"],
    ["/projects/5b1f/phases/new", "phases"],
    ["/clients/5b1f", "clients"],
    ["/content/new", "content"],
    ["/messages", "messages"],
    ["/appointments", "meetings"],
    ["/notifications", "announcements"],
    ["/forms/5b1f/answer", "forms"],
    ["/inquiries/5b1f", "inquiries"],
    ["/activity-reports", "reports"],
    ["/activity-reports/templates/new", "reports"],
    ["/activity-reports/5b1f", "activities"],
  ])("on %s is %s", (path, counter) => {
    expect(pageAllowance(path)).toBe(counter);
  });

  it("is nothing where they can only look, and unsaid where there is nothing to add", () => {
    expect(pageAllowance("/files")).toBe("look-only");
    expect(pageAllowance("/settings/staff")).toBe("look-only");
    expect(pageAllowance("/")).toBeNull();
  });
});
