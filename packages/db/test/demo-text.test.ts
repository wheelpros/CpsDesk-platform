import { describe, expect, it } from "vitest";
import { demoAgencies } from "../src/seed/data/demo-agencies";
import { directorPhases } from "../src/seed/data/demo-dashboard";
import { demoMeetings } from "../src/seed/data/demo-meetings";
import { demoProjects } from "../src/seed/data/demo-projects";
import { demoTranslations } from "../src/seed/data/translations";
import { demoTextIn } from "../src/seed/demo-text";
import { sampleSets, showcaseTexts } from "../src/seed/showcase";
import { LOCALES } from "../src/schema";

/** Every sample value a visitor reads: names, companies, titles, notes. */
function seededValues(): string[] {
  const samples = Object.values(sampleSets);
  const agencies = [...demoAgencies, ...samples.map((sample) => sample.cast)].flatMap((agency) => [
    ...agency.people.map((person) => person.name),
    ...agency.clients.flatMap((client) => [
      client.name,
      ...("description" in client && client.description ? [client.description] : []),
      client.owner.name,
      ...client.teammates.map((teammate) => teammate.name),
    ]),
    agency.signUp.name,
    agency.signUp.company,
  ]);
  const invitees = demoAgencies.map((agency) => agency.invitee.name);
  const projects = [
    ...Object.values(demoProjects),
    ...samples.map((sample) => sample.projects),
  ].flatMap((list) =>
    list.flatMap((project) => [
      project.title,
      project.description,
      ...project.phases.flatMap((phase) => [
        phase.title,
        phase.description,
        ...phase.team.map((member) => member.note),
      ]),
    ]),
  );
  const meetings = [
    ...Object.values(demoMeetings),
    ...samples.map((sample) => sample.meetings),
  ].flatMap((m) => [...m.topics, m.requestNote]);
  const dashboard = [
    ...Object.values(directorPhases),
    ...samples.map((sample) => sample.directorPhase),
  ].flatMap((phase) => [phase.title, phase.note]);
  return [...agencies, ...invitees, ...projects, ...meetings, ...dashboard];
}

const allTexts = [...demoTranslations, ...showcaseTexts];
const sameText = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

describe("demo translations", () => {
  it("cover every seeded value", () => {
    const known = new Set(allTexts.flatMap((entry) => Object.values(entry)));
    expect(seededValues().filter((value) => !known.has(value))).toEqual([]);
  });

  it("give each value one meaning", () => {
    const owners = new Map<string, object>();
    const shared = allTexts.flatMap((entry) =>
      [...new Set(Object.values(entry))].filter((form) => {
        const owner = owners.get(form);
        owners.set(form, entry);
        return owner !== undefined && !sameText(owner, entry);
      }),
    );
    expect(shared).toEqual([]);
  });

  it("have every language filled in", () => {
    const blank = allTexts.filter((entry) => LOCALES.some((locale) => !entry[locale]?.trim()));
    expect(blank).toEqual([]);
  });

  it("read the stored value in the visitor's language, either way round", () => {
    expect(demoTextIn("مطاعم الواحة", "en")).toBe("Oasis Restaurants");
    expect(demoTextIn("مطاعم الواحة", "ar")).toBe("مطاعم الواحة");
    expect(demoTextIn("Falcon Logistics", "ar")).toBe("فالكون للخدمات اللوجستية");
    expect(demoTextIn("مطاعم الواحة", "fr")).toBe("Restaurants Oasis");
    expect(demoTextIn("Oasis Restaurants", "it")).toBe("Ristoranti Oasis");
  });

  it("leave anything a visitor typed alone", () => {
    expect(demoTextIn("My own project", "ar")).toBe("My own project");
  });
});
