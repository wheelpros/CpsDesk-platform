import { expect, it } from "vitest";
import { readConfig } from "../src/config.js";

const env = {
  CONNECT_DATABASE_URL: "postgresql://connect_app@localhost/connect",
  CONNECT_REDIS_URL: "redis://localhost:6379/1",
  CONNECT_ENCRYPTION_KEY: "fixture",
};

it.each([undefined, "", "  "])("refuses production with the trusted proxy set to %j", (proxy) => {
  expect(() =>
    readConfig({ ...env, NODE_ENV: "production", CONNECT_TRUSTED_PROXY: proxy }),
  ).toThrow("CONNECT_TRUSTED_PROXY is required in production");
});

it("accepts production behind a named proxy", () => {
  const config = readConfig({
    ...env,
    NODE_ENV: "production",
    CONNECT_TRUSTED_PROXY: "10.0.0.0/8",
  });
  expect(config.CONNECT_TRUSTED_PROXY).toBe("10.0.0.0/8");
});

it.each(["development", "test", undefined])("leaves the proxy optional in %s", (mode) => {
  const config = readConfig({ ...env, NODE_ENV: mode, CONNECT_TRUSTED_PROXY: "" });
  expect(config.CONNECT_TRUSTED_PROXY).toBeUndefined();
  expect(config.CONNECT_PORT).toBe(3200);
});

it("names no values when the configuration is invalid", () => {
  expect(() => readConfig({ ...env, CONNECT_REDIS_URL: "secret" })).toThrow(
    "Missing or invalid gateway configuration.",
  );
});
