import { afterAll, beforeAll } from "vitest";
import { startGateway, type Gateway } from "../src/testing/gateway.js";

export function fixture() {
  let gateway: Gateway;
  beforeAll(async () => {
    gateway = await startGateway();
  });
  afterAll(() => gateway?.close());
  return () => gateway;
}
