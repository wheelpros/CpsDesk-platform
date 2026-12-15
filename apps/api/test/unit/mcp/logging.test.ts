import { expect, it } from "vitest";
import { pino } from "pino";
import { httpRedaction } from "../../../src/core/logging/logging.module";

it("keeps request correlation but removes pilot credentials and URL-bearing headers", () => {
  const lines: string[] = [];
  const logger = pino(
    { redact: httpRedaction(true) },
    {
      write: (chunk: string) => {
        lines.push(chunk);
      },
    },
  );
  const sensitive = "synthetic-private-value";
  logger.info({
    req: {
      id: "correlation",
      url: sensitive,
      params: { id: sensitive },
      query: { code: sensitive },
      headers: {
        authorization: sensitive,
        cookie: sensitive,
        referer: sensitive,
        "x-original-url": sensitive,
      },
      body: {
        ticket: sensitive,
        code_verifier: sensitive,
        refresh_token: sensitive,
        client_secret: sensitive,
      },
    },
    res: { headers: { location: sensitive, "set-cookie": sensitive } },
  });
  expect(lines.join("")).toContain("correlation");
  expect(lines.join("")).not.toContain(sensitive);
});
