import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FormField } from "./form-field";
import { Input } from "./input";

function render(messages: { help?: string; hint?: string; error?: string }) {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(
    <FormField label="WhatsApp" {...messages}>
      {({ id, describedBy, isInvalid, placeholder }) => (
        <Input
          id={id}
          placeholder={placeholder}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
        />
      )}
    </FormField>,
  );
  const input = root.querySelector("input")!;
  const described = (input.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
  return {
    input,
    descriptions: described.map((id) => root.querySelector<HTMLElement>(`[id="${id}"]`)!),
  };
}

describe("FormField", () => {
  it("shows help inside the control, and keeps it as a hidden description", () => {
    const { input, descriptions } = render({ help: "With the country code" });
    expect(input.placeholder).toBe("With the country code");
    expect(descriptions.map((node) => [node.textContent, node.hidden])).toEqual([
      ["With the country code", true],
    ]);
  });

  it("keeps the help described when an error shows under the control", () => {
    const { input, descriptions } = render({ help: "With the country code", error: "Too short" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(descriptions.map((node) => [node.textContent, node.hidden])).toEqual([
      ["With the country code", true],
      ["Too short", false],
    ]);
  });

  it("leaves a hint under the control, out of the placeholder", () => {
    const { input, descriptions } = render({ hint: "At least 12 characters" });
    expect(input.placeholder).toBe("");
    expect(descriptions.map((node) => [node.textContent, node.hidden])).toEqual([
      ["At least 12 characters", false],
    ]);
  });

  it("describes nothing when there is nothing to say", () => {
    expect(render({}).input.hasAttribute("aria-describedby")).toBe(false);
  });
});
