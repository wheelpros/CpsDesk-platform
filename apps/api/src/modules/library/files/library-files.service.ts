import { BadRequestException, Injectable } from "@nestjs/common";
import type {
  LibraryFile,
  LibraryPage,
  LibraryQuery,
  UpdateFile,
  UploadOptions,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { cleanFileName } from "../../../core/storage/upload/document-kind";
import { fileKindOf, nameWithExtension } from "../../../core/storage/upload/file-kind";
import { previewImage } from "../../../core/storage/image/preview-image";
import type { SpooledUpload } from "../../../core/storage/upload/spool-upload";
import { StorageService } from "../../../core/storage/storage.service";
import { LibraryPeopleService } from "../audience/library-people.service";
import { LibraryViewerService, type StaffLibraryViewer } from "../library-viewer";
import { LibraryFilesRepository } from "./library-files.repository";
import { toLibraryFile } from "./library-file-view";
import type { LibraryFileRecord } from "./file-audience.repository";
import { LibraryFileWritesRepository } from "./library-file-writes.repository";

const extensionOf = (name: string) => /\.[^.]+$/.exec(name)?.[0].toLowerCase() ?? "";

/** A staff member's own library, and what colleagues shared with them. */
@Injectable()
export class LibraryFilesService {
  constructor(
    private readonly viewers: LibraryViewerService,
    private readonly files: LibraryFilesRepository,
    private readonly writes: LibraryFileWritesRepository,
    private readonly people: LibraryPeopleService,
    private readonly storage: StorageService,
  ) {}

  async page(agencyId: string, user: UserRow, query: LibraryQuery): Promise<LibraryPage> {
    const viewer = await this.viewers.librarian(agencyId, user);
    const { records, total, kinds, counts } = await this.files.page(agencyId, viewer, query);
    const items = records.map((record) => toLibraryFile(record, viewer));
    return { ...pageFrom(items, total, query.page), kinds, counts };
  }

  /** Checked before the body is read, so nobody without Files can send bytes. */
  async uploader(agencyId: string, user: UserRow): Promise<StaffLibraryViewer> {
    return this.viewers.librarian(agencyId, user);
  }

  /** Nothing is kept until the type is known from the bytes; a failed save takes its objects back. */
  async upload(
    agencyId: string,
    viewer: StaffLibraryViewer,
    upload: SpooledUpload,
    options: UploadOptions,
    actor: Actor,
  ): Promise<LibraryFile> {
    await this.checkFolder(agencyId, viewer, options.folderId);
    await this.people.check(agencyId, viewer, options.team.userIds);
    const type = await fileKindOf(upload.path, upload.name);
    const folder = `library/${viewer.id}`;
    const keys: string[] = [];
    try {
      const stored = await this.storage.putSpooled(agencyId, folder, upload, type.contentType);
      keys.push(stored.key);
      const picture = type.kind === "image" ? await previewImage(upload.path) : null;
      const preview = picture
        ? await this.storage.put(agencyId, folder, picture, "image/webp")
        : null;
      if (preview) keys.push(preview.key);
      const id = await this.writes.add(
        agencyId,
        {
          ownerUserId: viewer.id,
          folderId: options.folderId,
          name: cleanFileName(nameWithExtension(upload.name, type), `file.${type.extensions[0]}`),
          kind: type.kind,
          contentType: type.contentType,
          sizeBytes: stored.sizeBytes,
          sha256: stored.sha256,
          storageKey: stored.key,
          previewKey: preview?.key ?? null,
          teamAccess: options.team.access,
        },
        options.team.userIds,
        actor,
      );
      return toLibraryFile(await this.own(agencyId, viewer, id), viewer);
    } catch (error) {
      await this.storage.removeQuietly(keys);
      throw error;
    }
  }

  async update(
    agencyId: string,
    user: UserRow,
    id: string,
    input: UpdateFile,
    actor: Actor,
  ): Promise<LibraryFile> {
    const { viewer, record, change } = await this.prepareUpdate(agencyId, user, id, input);
    await this.writes.update(agencyId, record.file, change, actor);
    return toLibraryFile(await this.own(agencyId, viewer, id), viewer);
  }

  /** The new name and folder a save would keep, once both are allowed. */
  async prepareUpdate(agencyId: string, user: UserRow, id: string, input: UpdateFile) {
    const viewer = await this.viewers.librarian(agencyId, user);
    const record = await this.own(agencyId, viewer, id);
    const { file } = record;
    const folder = await this.checkFolder(agencyId, viewer, input.folderId ?? null);
    const name = input.name === undefined ? undefined : cleanFileName(input.name, file.name);
    // The extension says what the file is, and the bytes settled that at upload.
    if (name !== undefined && extensionOf(name) !== extensionOf(file.name)) {
      throw new BadRequestException("name: keep the file's extension");
    }
    const change = {
      ...(name !== undefined && { name }),
      ...(input.folderId !== undefined && { folderId: input.folderId }),
    };
    return { viewer, record, folder, change };
  }

  async remove(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<void> {
    const viewer = await this.viewers.librarian(agencyId, user);
    const { file } = await this.own(agencyId, viewer, id);
    await this.storage.removeQuietly(await this.writes.remove(agencyId, file, actor));
  }

  /** The viewer's own file. Anyone else's, shared or not, is the same 404. */
  async own(agencyId: string, viewer: StaffLibraryViewer, id: string): Promise<LibraryFileRecord> {
    const record = isUuid(id) ? await this.files.findOwn(agencyId, viewer, id) : null;
    if (!record) throw notFound();
    return record;
  }

  private async checkFolder(agencyId: string, viewer: StaffLibraryViewer, id: string | null) {
    if (!id) return null;
    const folder = await this.files.ownFolder(agencyId, viewer.id, id);
    if (!folder) throw notFound();
    return folder;
  }
}
