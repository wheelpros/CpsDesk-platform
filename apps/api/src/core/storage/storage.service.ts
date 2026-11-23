import { createHash, randomUUID } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { OBJECT_STORE, type ObjectStore } from "./object-store";

export interface PutResult {
  key: string;
  sha256: string;
  sizeBytes: number;
}

/**
 * File bytes for every module. Keys always start agencies/<agencyId>/, so an
 * agency's files can be found, moved or erased together, and never collide
 * with another agency's. Callers keep the key in stored_files.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  constructor(@Inject(OBJECT_STORE) private readonly store: ObjectStore) {}

  /** Stores the bytes under a fresh key in the agency's folder, below `folder`. */
  async put(
    agencyId: string,
    folder: string,
    body: Buffer,
    contentType: string,
  ): Promise<PutResult> {
    const key = `agencies/${agencyId}/${folder}/${randomUUID()}`;
    await this.store.put(key, body, contentType);
    return {
      key,
      sha256: createHash("sha256").update(body).digest("hex"),
      sizeBytes: body.length,
    };
  }

  read(key: string): Promise<Buffer | null> {
    return this.store.get(key);
  }

  /**
   * Removes objects whose rows are already gone, so it runs after the commit.
   * A failure only leaves an unreachable object behind, so it is logged, not thrown.
   */
  async removeQuietly(keys: readonly string[]): Promise<void> {
    if (!keys.length) return;
    await this.store.remove(keys).catch((error: unknown) => {
      this.logger.warn({ err: error, keys: keys.length }, "Could not remove stored files");
    });
  }
}
