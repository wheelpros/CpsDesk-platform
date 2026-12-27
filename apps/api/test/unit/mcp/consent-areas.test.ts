import {
  ACCESS_SCOPES,
  ADMIN_SCOPES,
  CLIENT_SCOPES,
  CORE_SCOPES,
  IMAGE_SCOPES,
  LOCALES,
  PAGE_SCOPES,
  SHARED_SCOPES,
  STAFF_SCOPES,
  FORM_DELETION_SCOPES,
  TEAM_FORM_SCOPES,
  WRITE_SCOPES,
  type AccessScope,
} from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { accessCopy } from "../../../src/modules/connected-apps/consent/access-copy";
import { changeCount, groupAreas } from "../../../src/modules/connected-apps/consent/consent-areas";
import { areaIconName } from "../../../src/modules/connected-apps/consent/consent-icons";

const ticked = (scopes: readonly AccessScope[]) =>
  groupAreas(scopes)
    .reads.concat(groupAreas(scopes).writes)
    .filter((choice) => choice.ticked)
    .map(({ scope }) => scope);

describe("groupAreas", () => {
  it("puts views first and changes apart, keeping the offered order", () => {
    const { reads, writes } = groupAreas(["content:write", "clients:read", "team_forms:read"]);
    expect(reads.map(({ scope }) => scope)).toEqual(["clients:read", "team_forms:read"]);
    expect(writes.map(({ scope }) => scope)).toEqual(["content:write"]);
  });

  it("ticks only plain staff views", () => {
    expect(ticked(CORE_SCOPES)).toEqual(CORE_SCOPES.filter((s) => s !== "announcements:read"));
    expect(ticked(STAFF_SCOPES)).toEqual(["content:read", "summaries:read"]);
    for (const group of [
      WRITE_SCOPES,
      SHARED_SCOPES,
      ADMIN_SCOPES,
      IMAGE_SCOPES,
      TEAM_FORM_SCOPES,
      FORM_DELETION_SCOPES,
      PAGE_SCOPES,
      CLIENT_SCOPES,
    ])
      expect(ticked(group)).toEqual([]);
  });

  it("says marking as read is immediate only when such an area is offered", () => {
    expect(groupAreas(["content:write"]).immediate).toBe(false);
    expect(groupAreas(["messages:write"]).immediate).toBe(true);
    expect(groupAreas(["my_notifications:write"]).immediate).toBe(true);
    expect(groupAreas([])).toEqual({ reads: [], writes: [], immediate: false });
  });
});

describe("changeCount", () => {
  it.each([
    ["en", 1, "1 area, off until you tick it"],
    ["en", 8, "8 areas, all off until you tick them"],
    ["ar", 1, "مجال واحد، متوقف حتى تحدده"],
    ["ar", 2, "مجالان، كلاهما متوقف حتى تحددهما"],
    ["ar", 8, "8 مجالات، كلها متوقفة حتى تحددها"],
    ["ar", 11, "11 مجالًا، كلها متوقفة حتى تحددها"],
    ["ar", 100, "100 مجال، كلها متوقفة حتى تحددها"],
    ["fr", 1, "1 domaine, désactivé tant que vous ne le cochez pas"],
    ["de", 3, "3 Bereiche, alle aus, bis Sie sie anhaken"],
  ] as const)("in %s for %i", (locale, count, text) => {
    expect(changeCount(locale, count)).toBe(text);
  });
});

it("names, describes and draws every area in every language", () => {
  for (const scope of ACCESS_SCOPES) expect(areaIconName(scope), scope).toBeDefined();
  for (const locale of LOCALES)
    for (const scope of ACCESS_SCOPES) {
      expect(accessCopy[locale].names[scope], locale + " " + scope).toMatch(/\S/);
      expect(accessCopy[locale].areas[scope], locale + " " + scope).toMatch(/\S/);
    }
});
