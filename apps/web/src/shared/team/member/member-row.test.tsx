import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, expect, it } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { MemberRow } from "./member-row";

beforeAll(() => applyLocale("en"));

const member = {
  name: "نور",
  photoUrl: null,
  status: "todo" as const,
  assignmentNote: "Draw it",
  workNote: null,
  requireEstimate: true,
  estimateMinutes: null,
};

function rowFor(role: string | null) {
  const markup = renderToStaticMarkup(<MemberRow member={member} role={role} />);
  return new DOMParser().parseFromString(markup, "text/html").body;
}

it("puts the role on the name's line, and leaves no empty brackets without one", () => {
  expect(rowFor("Admin").textContent).toContain("نور (Admin)");
  expect(rowFor(null).textContent).not.toContain("(");
});

it("isolates the name, so it reads right in a page of the other direction", () => {
  expect(rowFor("Admin").querySelector("bdi")?.textContent).toBe("نور");
});
