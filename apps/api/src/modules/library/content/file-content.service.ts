import type { Readable } from "node:stream";
import { Injectable } from "@nestjs/common";
import { LIBRARY_TEXT_PREVIEW_BYTES } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { StorageService } from "../../../core/storage/storage.service";
import { SharedFilesRepository } from "../client/shared-files.repository";
import { previewOf, type LibraryFileRow } from "../file-view";
import { LibraryFilesRepository } from "../files/library-files.repository";
import { LibraryViewerService } from "../library-viewer";

export interface FilePreview {
  name: string;
  contentType: string;
  body: Readable;
}

/** The bytes of a file, for whoever may open it. Checked on every request. */
@Injectable()
export class FileContentService {
  constructor(
    private readonly viewers: LibraryViewerService,
    private readonly files: LibraryFilesRepository,
    private readonly shared: SharedFilesRepository,
    private readonly storage: StorageService,
  ) {}

  async preview(agencyId: string, user: UserRow, id: string): Promise<FilePreview> {
    const { file } = await this.openable(agencyId, user, id);
    const kind = previewOf(file);
    const body = kind && (await this.storage.stream(file.previewKey ?? file.storageKey));
    if (!body) throw notFound();
    return {
      name: file.name,
      contentType: kind === "image" ? "image/webp" : file.contentType,
      body: kind === "text" ? firstBytes(body, LIBRARY_TEXT_PREVIEW_BYTES) : body,
    };
  }

  /** A short-lived link to the original, recorded before it is handed out. */
  async downloadLink(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<string> {
    const { file, viewer } = await this.openable(agencyId, user, id);
    const link = await this.storage.downloadUrl(file.storageKey, file.name);
    await this.files.recordDownload(agencyId, file, actor);
    if (viewer.kind === "client") await this.shared.markSeen(agencyId, viewer, file.id);
    return link;
  }

  private async openable(agencyId: string, user: UserRow, id: string) {
    const viewer = await this.viewers.of(agencyId, user);
    const file: LibraryFileRow | null = isUuid(id)
      ? await this.files.findOpenable(agencyId, viewer, id)
      : null;
    if (!file) throw notFound();
    return { file, viewer };
  }
}

function firstBytes(body: Readable, limit: number): Readable {
  return body.compose(async function* (source: AsyncIterable<Buffer>) {
    let left = limit;
    for await (const chunk of source) {
      if (chunk.length >= left) {
        yield chunk.subarray(0, left);
        return;
      }
      left -= chunk.length;
      yield chunk;
    }
  }) as Readable;
}
