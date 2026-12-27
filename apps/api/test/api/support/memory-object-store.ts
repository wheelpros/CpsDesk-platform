import { readFile } from "node:fs/promises";
import { Readable } from "node:stream";
import type { ObjectStore } from "../../../src/core/storage/object-store";

/** Keeps objects in memory, so API tests that don't look at S3 need no container. */
export class MemoryObjectStore implements ObjectStore {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    this.objects.set(key, { body, contentType });
  }

  async putFile(key: string, path: string, contentType: string): Promise<void> {
    this.objects.set(key, { body: await readFile(path), contentType });
  }

  async stream(key: string, maxBytes?: number): Promise<Readable | null> {
    const object = this.objects.get(key);
    return object ? Readable.from([object.body.subarray(0, maxBytes)]) : null;
  }

  async downloadUrl(key: string, fileName: string, seconds: number): Promise<string> {
    return `https://store.test/${key}?name=${encodeURIComponent(fileName)}&expires=${seconds}`;
  }

  async get(key: string): Promise<Buffer | null> {
    return this.objects.get(key)?.body ?? null;
  }

  async remove(keys: readonly string[]): Promise<void> {
    for (const key of keys) this.objects.delete(key);
  }

  async removeFolder(folder: string): Promise<void> {
    await this.remove([...this.objects.keys()].filter((key) => key.startsWith(folder)));
  }
}
