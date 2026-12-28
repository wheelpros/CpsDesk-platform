import { createHash, randomUUID } from "node:crypto";
import type { Readable } from "node:stream";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { SpooledUpload } from "./upload/spool-upload";
import { OBJECT_STORE, type ObjectStore } from "./object-store";

const DOWNLOAD_LINK_SECONDS = 60;
const UUID = /^[0-9a-f-]{36}$/;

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
    const key = newKey(agencyId, folder);
    await this.store.put(key, body, contentType);
    return {
      key,
      sha256: createHash("sha256").update(body).digest("hex"),
      sizeBytes: body.length,
    };
  }

  /** As put(), for an upload waiting on disk. */
  async putSpooled(
    agencyId: string,
    folder: string,
    upload: SpooledUpload,
    contentType: string,
  ): Promise<PutResult> {
    const key = newKey(agencyId, folder);
    await this.store.putFile(key, upload.path, contentType);
    return { key, sha256: upload.sha256, sizeBytes: upload.sizeBytes };
  }

  read(key: string): Promise<Buffer | null> {
    return this.store.get(key);
  }

  stream(key: string, maxBytes?: number): Promise<Readable | null> {
    return this.store.stream(key, maxBytes);
  }

  /** A signed link for a viewer already checked; it stops working within a minute. */
  downloadUrl(key: string, fileName: string): Promise<string> {
    return this.store.downloadUrl(key, fileName, DOWNLOAD_LINK_SECONDS);
  }

  /** Erases every file an agency has. Only for one that is being deleted: nothing brings them back. */
  async removeAgency(agencyId: string): Promise<void> {
    if (!UUID.test(agencyId)) throw new Error("removeAgency: invalid agency id");
    await this.store.removeFolder(agencyFolder(agencyId));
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

const agencyFolder = (agencyId: string) => `agencies/${agencyId}/`;

const newKey = (agencyId: string, folder: string) =>
  `${agencyFolder(agencyId)}${folder}/${randomUUID()}`;
