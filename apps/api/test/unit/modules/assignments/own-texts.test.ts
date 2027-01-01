import { expect, it } from "vitest";
import { filledTexts, replacedTexts } from "../../../../src/modules/assignments/own-texts";

const open = { given: ["caption", "link", "image"], lock: null };
const now = { caption: "Old words", link: null };

it("sets each text beside what it replaces", () => {
  const texts = filledTexts(open, now, { caption: "New words", link: "https://acme.example" });
  expect(texts).toEqual({
    caption: { from: "Old words", to: "New words" },
    link: { from: null, to: "https://acme.example" },
  });
  expect(replacedTexts(texts!)).toEqual(["caption"]);
});

it("leaves out what wasn't sent", () => {
  expect(filledTexts(open, now, { caption: "New words", link: undefined })).toEqual({
    caption: { from: "Old words", to: "New words" },
  });
});

it("refuses an input nobody gave them, a locked one, an empty one and one that says the same", () => {
  const caption = { caption: "New words" };
  expect(filledTexts({ ...open, given: ["link"] }, now, caption)).toBeNull();
  expect(filledTexts({ ...open, lock: "review" }, now, caption)).toBeNull();
  for (const same of [{ caption: "" }, { link: null }, { caption: "Old words" }, {}])
    expect(filledTexts(open, now, same)).toBeNull();
  // One refused text refuses them all, so nobody confirms half of what they asked for.
  expect(filledTexts(open, now, { ...caption, link: null })).toBeNull();
});
