import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, expect, it } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { newMember } from "./team-member";
import { TeamField } from "./team-field";

const saved = [{ id: "u1", name: "نور", role: "admin" }];

const inputs = {
  all: ["caption", "link"],
  labelOf: (input: string) => input,
  state: { caption: true, link: false },
};

const markupOf = (members = [newMember("u1")], limit = 5) =>
  renderToStaticMarkup(
    <TeamField
      people={[{ id: "u2", name: "Omar", role: "super_admin" }]}
      saved={saved}
      inputs={inputs}
      value={members}
      onChange={() => undefined}
      limit={limit}
      pending={false}
      own={{ userId: "u2", fields: <p>Only mine</p> }}
    />,
  );

beforeAll(async () => {
  await applyLocale("en");
});

it("names someone who can no longer be added, isolated, with every control of the card", () => {
  const markup = markupOf([{ ...newMember("u1"), assignmentNote: "Draw it" }]);
  expect(markup).toContain(">نور</bdi>");
  for (const label of ["Progress of", "Assignment note for", "Remove"]) {
    expect(markup).toContain(`aria-label="${label} \u2068نور\u2069"`);
  }
  expect(markup).toContain("Draw it");
  expect(markup).toContain('type="checkbox"');
  expect(markup).toContain("0 of 1 done");
  expect(markup).not.toContain("Only mine");
});

it("ticks what each person fills in, and says so when that is nothing", () => {
  const markup = markupOf([{ ...newMember("u1"), inputs: ["link"] }]);
  expect(markup).toContain('aria-label="What \u2068نور\u2069 fills in"');
  expect(markup).not.toContain("No inputs ticked");
  expect(markupOf()).toContain("No inputs ticked: they can update only their progress and note.");
});

it("shows the viewer's own fields on their own card", () => {
  expect(markupOf([newMember("u2")])).toContain("Only mine");
});

it("says so when nobody is on it, and when nobody else fits", () => {
  expect(markupOf([])).toContain("Nobody is on this yet.");
  expect(markupOf(undefined, 1)).toContain("No more people can be added.");
});
