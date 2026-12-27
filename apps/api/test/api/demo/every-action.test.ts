import "reflect-metadata";
import { RequestMethod } from "@nestjs/common";
import { ModulesContainer } from "@nestjs/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ADDS, DELETES, OPEN, UNCOUNTED } from "../../../src/modules/demo/limits/approved-actions";
import { REFUSED } from "../../../src/modules/demo/limits/refused-actions";
import { startTestApp, type TestApp } from "../support/test-app";

const approved = [ADDS, DELETES].flatMap((counted) => Object.values(counted).flat());
const decided = [...OPEN, ...UNCOUNTED, ...approved, ...REFUSED];

interface Route {
  name: string;
  needsDecision: boolean;
}

/** Every route of the API with all of it switched on, read from the controllers themselves. */
function routesOf(app: TestApp["app"]): Route[] {
  const controllers = [...app.get(ModulesContainer).values()].flatMap((module) => [
    ...module.controllers.values(),
  ]);
  return controllers.flatMap(({ metatype }) => {
    const type = metatype as { prototype: Record<string, unknown> };
    return Object.getOwnPropertyNames(type.prototype).flatMap((key) => {
      const handler = type.prototype[key];
      if (typeof handler !== "function" || key === "constructor") return [];
      return routesOfHandler(type, handler);
    });
  });
}

function routesOfHandler(controller: object, handler: object): Route[] {
  const method = Reflect.getMetadata("method", handler) as RequestMethod | undefined;
  if (method === undefined) return [];
  const isMarked = (mark: string) =>
    Boolean(Reflect.getMetadata(mark, handler) ?? Reflect.getMetadata(mark, controller));
  const isProtocol = Object.getOwnPropertySymbols(
    Object.fromEntries(Reflect.getMetadataKeys(handler).map((key) => [key, true])),
  ).some((key) => key.description === "OAuth or bearer, never browser identity");
  // The host names no agency there, so there is no copy to limit.
  if (isMarked("cpsdesk:no-tenant")) return [];
  const isRead = method === RequestMethod.GET;
  return pathsOf(controller).flatMap((base) =>
    pathsOf(handler).map((path) => ({
      name: `${RequestMethod[method]} /${["api", base, path].filter(Boolean).join("/")}`,
      needsDecision: !isRead || isProtocol || isMarked("cpsdesk:public"),
    })),
  );
}

const pathsOf = (target: object): string[] =>
  [Reflect.getMetadata("path", target) as string | string[]]
    .flat()
    .map((path) => path.replace(/^\/|\/$/g, ""));

describe("every action of the API", () => {
  let testApp: TestApp;
  let routes: Route[];

  beforeAll(async () => {
    testApp = await startTestApp({ pilot: true, redis: true, publicInquiries: true });
    routes = routesOf(testApp.app);
  }, 180_000);

  afterAll(async () => {
    await testApp?.close();
  });

  it("is either approved for a visitor's demo or refused on purpose", () => {
    const undecided = routes
      .filter((route) => route.needsDecision && !decided.includes(route.name))
      .map((route) => route.name);
    expect(undecided, "Add these to approved-actions.ts or refused-actions.ts").toEqual([]);
  });

  it("is decided once, and still exists", () => {
    expect(decided.filter((name, index) => decided.indexOf(name) !== index)).toEqual([]);
    const names = new Set(routes.map((route) => route.name));
    expect(decided.filter((name) => !names.has(name))).toEqual([]);
  });

  it("goes by the name the server knows it by", () => {
    const server = testApp.app.getHttpAdapter().getInstance();
    const unknown = decided
      .filter((name) => !name.includes("/.well-known/"))
      .filter((name) => {
        const [method, url] = name.split(" ") as ["GET", string];
        return !server.hasRoute({ method, url });
      });
    expect(unknown).toEqual([]);
  });
});
