import { expect, type Locator } from "./fixtures";

/** The help sits inside the empty field, whole at this width, and is read out with it. */
export async function expectHelpInside(field: Locator, help: string) {
  await expect(field).toHaveAccessibleDescription(help);
  const shown = await field.evaluate((element) => {
    const pickerText = element.querySelector<HTMLElement>("span.truncate");
    if (pickerText)
      return {
        text: pickerText.textContent,
        fits: pickerText.scrollWidth <= pickerText.clientWidth,
      };
    const { placeholder } = element as HTMLInputElement;
    // Isolates only order Arabic help in a field typed left to right.
    const text = placeholder.replace(/[\u2068\u2069]/g, "");
    if (element instanceof HTMLTextAreaElement)
      return { text, fits: element.scrollHeight <= element.clientHeight };
    const style = getComputedStyle(element);
    const pen = document.createElement("canvas").getContext("2d")!;
    pen.font = style.font;
    const room =
      element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return { text, fits: pen.measureText(text).width <= room };
  });
  expect(shown).toEqual({ text: help, fits: true });
}
