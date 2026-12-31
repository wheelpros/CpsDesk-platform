import type { LightMyRequestResponse } from "fastify";
import { expect } from "vitest";
import type { ZodType } from "zod";

/** The body, once it is exactly what the contract promises: parsing alone would hide extra fields. */
export function replyOf<T>(res: LightMyRequestResponse, schema: ZodType<T>, status = 200): T {
  expect(res.statusCode, res.body).toBe(status);
  const body: unknown = res.json();
  const parsed = schema.parse(body);
  expect(body).toStrictEqual(parsed);
  return parsed;
}
