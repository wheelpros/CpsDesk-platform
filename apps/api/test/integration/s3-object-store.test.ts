import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StartedTestContainer } from "testcontainers";
import { loadConfig } from "../../src/config";
import { S3ObjectStore } from "../../src/core/storage/s3-object-store";
import { StorageService } from "../../src/core/storage/storage.service";
import { S3_ACCESS_KEY, S3_SECRET_KEY, startSeaweedFs } from "../api/support/seaweedfs";

let container: StartedTestContainer;
let storage: StorageService;
const agencyId = crypto.randomUUID();

beforeAll(async () => {
  const s3 = await startSeaweedFs();
  container = s3.container;
  const config = loadConfig({
    DATABASE_URL: "postgres://unused@localhost/unused",
    BASE_DOMAIN: "cpsdesk.test",
    S3_ENDPOINT: s3.endpoint,
    S3_ACCESS_KEY,
    S3_SECRET_KEY,
    S3_BUCKET: "storage-test",
  });
  storage = new StorageService(new S3ObjectStore(config));
}, 180_000);

afterAll(async () => {
  await container?.stop();
});

describe("file storage on S3", () => {
  it("keeps each object under its agency's folder and reads it back", async () => {
    const body = Buffer.from("hello from a phase");
    const put = await storage.put(agencyId, "projects/p1", body, "text/plain");
    expect(put.key).toMatch(new RegExp(`^agencies/${agencyId}/projects/p1/[0-9a-f-]{36}$`));
    expect(put.sizeBytes).toBe(body.length);
    expect(put.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(await storage.read(put.key)).toEqual(body);
  });

  it("reads nothing for a key that was never stored", async () => {
    expect(await storage.read(`agencies/${agencyId}/missing`)).toBeNull();
  });

  it("removes objects, and shrugs off ones already gone", async () => {
    const a = await storage.put(agencyId, "x", Buffer.from("a"), "text/plain");
    const b = await storage.put(agencyId, "x", Buffer.from("b"), "text/plain");
    await storage.removeQuietly([a.key, b.key, `agencies/${agencyId}/never`]);
    expect(await storage.read(a.key)).toBeNull();
    expect(await storage.read(b.key)).toBeNull();
  });

  it("erases every file of one agency and none of another's", async () => {
    const other = crypto.randomUUID();
    const mine = await storage.put(agencyId, "photos", Buffer.from("mine"), "text/plain");
    const theirs = await storage.put(other, "photos", Buffer.from("theirs"), "text/plain");
    await storage.removeAgency(agencyId);
    expect(await storage.read(mine.key)).toBeNull();
    expect(await storage.read(theirs.key)).toEqual(Buffer.from("theirs"));
    await expect(storage.removeAgency("")).rejects.toThrow(/invalid agency id/);
  });
});
