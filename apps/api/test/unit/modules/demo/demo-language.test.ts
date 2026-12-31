import { describe, expect, it } from "vitest";
import {
  demoLanguageOf,
  inDemoLanguage,
} from "../../../../src/modules/demo/language/demo-language";

describe("demoLanguageOf", () => {
  it("takes the first language asked for", () => {
    expect(demoLanguageOf("ar-SA,en;q=0.8")).toBe("ar");
    expect(demoLanguageOf("en-GB,ar;q=0.8")).toBe("en");
  });

  it("reads every portal language, and English for any other", () => {
    expect(demoLanguageOf("fr-CA")).toBe("fr");
    expect(demoLanguageOf("de")).toBe("de");
    expect(demoLanguageOf("ja")).toBe("en");
  });

  it("has nothing to go on without the header", () => {
    expect(demoLanguageOf(undefined)).toBeNull();
    expect(demoLanguageOf("")).toBeNull();
  });
});

describe("inDemoLanguage", () => {
  it("swaps sample values deep in a reply and keeps everything else", () => {
    const at = new Date("2026-12-12T09:00:00Z");
    const reply = {
      items: [{ title: "مطاعم الواحة", status: "active", at, count: 2, tags: ["Layouts"] }],
      "مطاعم الواحة": null,
    };
    expect(inDemoLanguage(reply, "en")).toEqual({
      items: [{ title: "Oasis Restaurants", status: "active", at, count: 2, tags: ["Layouts"] }],
      "مطاعم الواحة": null,
    });
    expect(inDemoLanguage(reply, "ar")).toMatchObject({ items: [{ tags: ["التخطيطات"] }] });
    expect(inDemoLanguage(reply, "es")).toMatchObject({ items: [{ title: "Restaurantes Oasis" }] });
  });

  it("says a sample contract is written in the reader's language, and leaves a visitor's own", () => {
    const text = { fields: {}, sections: [], own: [] };
    const sample = { title: "مطاعم الواحة", language: "ar", text };
    expect(inDemoLanguage(sample, "de")).toEqual({
      title: "Oasis Restaurants",
      language: "de",
      text,
    });
    expect(inDemoLanguage({ ...sample, title: "Our own" }, "de")).toMatchObject({ language: "ar" });
    expect(inDemoLanguage({ name: "مطاعم الواحة", language: "ar" }, "de")).toMatchObject({
      language: "ar",
    });
  });

  it("leaves files and other objects alone", () => {
    const file = Buffer.from("مطاعم الواحة");
    expect(inDemoLanguage(file, "en")).toBe(file);
  });
});
