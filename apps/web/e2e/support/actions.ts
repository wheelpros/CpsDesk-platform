import type { Locator, Page, TestInfo } from "@playwright/test";
import { isPhone } from "./portal";

/** Picks from an open actions menu: a drop-down on a desktop, a sheet on a phone. */
export const chooseAction = (page: Page, info: TestInfo, name: string) =>
  isPhone(info)
    ? page.getByRole("dialog").last().getByRole("button", { name, exact: true }).click()
    : page.getByRole("menuitem", { name, exact: true }).click();

/** Picks a pop-up's less common action, kept under More. */
export async function chooseFromMore(popup: Locator, info: TestInfo, more: string, name: string) {
  await popup.getByRole("button", { name: more, exact: true }).click();
  await chooseAction(popup.page(), info, name);
}
