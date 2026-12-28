import type { Readable } from "node:stream";

/** Where file bytes live. S3 in production; tests may hand in their own. */
export interface ObjectStore {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** Streams a file from disk, so a large upload is never held in memory. */
  putFile(key: string, path: string, contentType: string): Promise<void>;
  /** The object's bytes, or null when there is none under that key. */
  get(key: string): Promise<Buffer | null>;
  /** The object as a stream (its first maxBytes, when given), or null when there is none under that key. */
  stream(key: string, maxBytes?: number): Promise<Readable | null>;
  /** A link that downloads the object under that name, for a short time. */
  downloadUrl(key: string, fileName: string, seconds: number): Promise<string>;
  remove(keys: readonly string[]): Promise<void>;
  /** Removes every object whose key starts with this folder, which ends in a slash. */
  removeFolder(folder: string): Promise<void>;
}

export const OBJECT_STORE = Symbol("OBJECT_STORE");
