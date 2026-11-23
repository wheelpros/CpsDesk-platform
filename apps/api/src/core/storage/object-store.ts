/** Where file bytes live. S3 in production; tests may hand in their own. */
export interface ObjectStore {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** The object's bytes, or null when there is none under that key. */
  get(key: string): Promise<Buffer | null>;
  remove(keys: readonly string[]): Promise<void>;
}

export const OBJECT_STORE = Symbol("OBJECT_STORE");
