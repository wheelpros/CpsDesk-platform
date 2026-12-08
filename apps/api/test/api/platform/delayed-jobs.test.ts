import { RedisContainer, type StartedRedisContainer } from "@testcontainers/redis";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BullMqDelayedJobs } from "../../../src/core/jobs/bullmq-delayed-jobs";

let redis: StartedRedisContainer;
let jobs: BullMqDelayedJobs;

beforeAll(async () => {
  redis = await new RedisContainer("redis:8-alpine").start();
  jobs = new BullMqDelayedJobs(redis.getConnectionUrl());
}, 120_000);

afterAll(async () => {
  await jobs?.onModuleDestroy();
  await redis?.stop();
});

describe("delayed jobs in Redis", () => {
  it("run once after the delay, however often they were scheduled meanwhile", async () => {
    const ran: unknown[] = [];
    let done!: () => void;
    const finished = new Promise<void>((resolve) => (done = resolve));
    jobs.handle<{ n: number }>("digest-test", async (data) => {
      ran.push(data);
      done();
    });
    await jobs.schedule("digest-test", "acme.person", { n: 1 }, 300);
    await jobs.schedule("digest-test", "acme.person", { n: 2 }, 300);
    await finished;
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(ran).toEqual([{ n: 1 }]);
  });
});
