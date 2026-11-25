import { test as base } from "@playwright/test";

import { browseLikeAgencyVisitors } from "./environment";

export { expect, type Page } from "@playwright/test";

/** The phone's "Log In" / "Register" button that opens the form from the login slideshow. */
export const slideshowIntro = (page: import("@playwright/test").Page) =>
  page.locator('button[aria-controls="auth-form"]');

/**
 * On a phone the Log In and Register pages open on the slideshow. Tests about
 * the form step past it the way a person would, by tapping its button;
 * login-slideshow.spec.ts uses the plain `test` to check that step itself.
 */
export const test = base.extend({
  context: async ({ context }, provide) => {
    await browseLikeAgencyVisitors(context);
    await provide(context);
  },
  page: async ({ page }, provide) => {
    await page.addLocatorHandler(slideshowIntro(page), (intro) => intro.click());
    await provide(page);
  },
});
