import { describe, expect, it } from "vitest";
import { placeDictation, type FieldSnapshot } from "./dictation-text";

const field = (overrides: Partial<FieldSnapshot>): FieldSnapshot => ({
  value: "",
  selectionStart: 0,
  selectionEnd: 0,
  focused: true,
  maxLength: -1,
  ...overrides,
});

describe("placeDictation", () => {
  it("fills an empty box", () => {
    expect(placeDictation(field({}))("hello there")).toEqual({ value: "hello there", caret: 11 });
  });

  it("drops the spaces the engine adds around words", () => {
    expect(placeDictation(field({}))(" hello ").value).toBe("hello");
  });

  it("adds a space after existing text", () => {
    const place = placeDictation(field({ value: "Notes:", selectionStart: 6, selectionEnd: 6 }));
    expect(place("call back")).toEqual({ value: "Notes: call back", caret: 16 });
  });

  it("inserts at the caret with a space before the following text", () => {
    const place = placeDictation(field({ value: "one three", selectionStart: 4, selectionEnd: 4 }));
    expect(place("two")).toEqual({ value: "one two three", caret: 7 });
  });

  it("replaces the selection", () => {
    const place = placeDictation(
      field({ value: "one TWO three", selectionStart: 4, selectionEnd: 8 }),
    );
    expect(place("two").value).toBe("one two three");
  });

  it("appends when the box was never focused", () => {
    const place = placeDictation(field({ value: "start", focused: false }));
    expect(place("end").value).toBe("start end");
  });

  it("stops at the box's limit", () => {
    const place = placeDictation(
      field({ value: "abc", selectionStart: 3, selectionEnd: 3, maxLength: 8 }),
    );
    expect(place("defghijk")).toEqual({ value: "abc defg", caret: 8 });
  });

  it("leaves a full box as it is", () => {
    const place = placeDictation(
      field({ value: "abcd", selectionStart: 4, selectionEnd: 4, maxLength: 4 }),
    );
    expect(place("more")).toEqual({ value: "abcd", caret: 4 });
  });

  it("keeps Arabic text as spoken", () => {
    expect(placeDictation(field({}))("مرحبا بك").value).toBe("مرحبا بك");
  });
});
