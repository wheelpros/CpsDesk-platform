import { Controller, Get, Module, ServiceUnavailableException } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { afterAll, beforeAll, expect, it } from "vitest";
import { ApiErrorFilter } from "../../../src/core/http/error.filter";
import { PilotTraffic } from "../../../src/modules/oauth/traffic";

const marker = "private-test-value";

// These routes exist only in the isolated test application.
@Controller()
class FailureController {
  @Get("projects/:id")
  unexpected() {
    throw new Error(marker);
  }

  @Get("files/:id")
  unavailable() {
    throw new ServiceUnavailableException({ code: marker, message: marker });
  }

  @PilotTraffic("mcp")
  @Get("mcp")
  protocol() {
    throw new Error(marker);
  }
}

@Module({ controllers: [FailureController] })
class FailureModule {}

let app: NestFastifyApplication;
const errors: unknown[] = [];

beforeAll(async () => {
  app = await NestFactory.create<NestFastifyApplication>(FailureModule, new FastifyAdapter(), {
    logger: {
      log() {},
      warn() {},
      error(message: unknown) {
        errors.push(message);
      },
    },
  });
  app.useGlobalFilters(new ApiErrorFilter());
  await app.init();
});

afterAll(async () => {
  await app?.close();
});

it.each([
  ["projects", 500],
  ["files", 503],
] as const)(
  "keeps %s failure details out of the response and filter log",
  async (resource, status) => {
    const before = errors.length;
    const reply = await app.inject({ url: `/${resource}/${marker}?detail=${marker}` });
    expect(reply.statusCode).toBe(status);
    expect(reply.json()).toStrictEqual({
      error: { code: "internal_error", message: "Something went wrong" },
    });
    expect(errors.slice(before)).toStrictEqual([
      {
        event: "api_request_failed",
        method: "GET",
        route: `/${resource}/:id`,
        status,
      },
    ]);
  },
);

it("keeps the pilot failure event limited to operation and status", async () => {
  const before = errors.length;
  const reply = await app.inject({ url: `/mcp?detail=${marker}` });
  expect(reply.statusCode).toBe(500);
  expect(reply.body).not.toContain(marker);
  expect(errors.slice(before)).toStrictEqual([
    {
      event: "mcp_request_failed",
      operation: "mcp",
      status: 500,
    },
  ]);
});
