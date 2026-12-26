import { test as base } from "@playwright/test";

import { browseLikeAgencyVisitors } from "./environment";

export { expect, type Locator, type Page } from "@playwright/test";

export const test = base.extend({
  context: async ({ context }, provide) => {
    await browseLikeAgencyVisitors(context);
    await provide(context);
  },
});
