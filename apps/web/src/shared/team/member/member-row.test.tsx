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

const textOf = (role: string | null) =>
  renderToStaticMarkup(<MemberRow member={member} role={role} />).replace(/<[^>]+>/g, "");

it("puts the role on the name's line, and leaves no empty brackets without one", () => {
  expect(textOf("Admin")).toContain("نور (Admin)");
  expect(textOf(null)).not.toContain("(");
});

it("isolates the name, so it reads right in a page of the other direction", () => {
  const markup = renderToStaticMarkup(<MemberRow member={member} role="Admin" />);
  expect(markup).toMatch(/<bdi[^>]*>نور<\/bdi>/);
});
