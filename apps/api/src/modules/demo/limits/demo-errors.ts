import { ForbiddenException, GoneException } from "@nestjs/common";

export const demoEnded = () =>
  new GoneException({ code: "demo_ended", message: "This demo has ended" });

export const notInDemo = () =>
  new ForbiddenException({ code: "demo_refused", message: "This isn't available in the demo" });

export const demoLimitReached = () =>
  new ForbiddenException({
    code: "demo_limit_reached",
    message: "The demo's limit for this page is reached",
  });
