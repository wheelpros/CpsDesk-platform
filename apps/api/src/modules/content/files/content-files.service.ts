import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import { CONTENT_IMAGE_KINDS, type ContentFileKind, type Post } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { cleanFileName, sniffDocument } from "../../../core/storage/upload/document-kind";
import type { Upload } from "../../../core/storage/upload/read-upload";
import type { WebpImage } from "../../../core/storage/image/reencode-image";
import { toStoredImage } from "../../../core/storage/image/stored-image";
import { StorageService } from "../../../core/storage/storage.service";
import { ownPartError } from "../../assignments/own-part-refusal";
import { canEditPost, postInputLock } from "../content-rules";
import { ContentViewerService, type StaffViewer } from "../content-viewer";
import { factsOf, PostsService } from "../posts/posts.service";
import type { ContentFileRow, PostRecord } from "../posts/posts.repository";
import { ContentFilesRepository } from "./content-files.repository";

interface Prepared {
  bytes: Buffer;
  name: string;
  contentType: string;
}

/**
 * A post's images and files: uploads, removals and checked downloads. Bytes
 * go to storage before the row is written and are taken back out if the row
 * can't be; objects of removed rows go once the removal has committed.
 */
@Injectable()
export class ContentFilesService {
  constructor(
    private readonly viewers: ContentViewerService,
    private readonly posts: PostsService,
    private readonly files: ContentFilesRepository,
    private readonly storage: StorageService,
  ) {}

  async add(
    agencyId: string,
    user: UserRow,
    postId: string,
    kind: ContentFileKind,
    upload: Upload,
    actor: Actor,
  ): Promise<Post> {
    await this.changeable(agencyId, user, postId, kind);
    return this.store(agencyId, user, postId, kind, await prepare(kind, upload), actor);
  }

  async addImage(
    agencyId: string,
    user: UserRow,
    postId: string,
    image: WebpImage,
    actor: Actor,
    onRollback: (cleanup: () => Promise<void>) => void,
  ) {
    await this.changeable(agencyId, user, postId, "image");
    return this.store(
      agencyId,
      user,
      postId,
      "image",
      { bytes: image.content, name: "image.webp", contentType: image.contentType },
      actor,
      onRollback,
    );
  }

  private async store(
    agencyId: string,
    user: UserRow,
    postId: string,
    kind: ContentFileKind,
    prepared: Prepared,
    actor: Actor,
    onRollback?: (cleanup: () => Promise<void>) => void,
  ) {
    const folder = `content/${postId}`;
    const put = await this.storage.put(agencyId, folder, prepared.bytes, prepared.contentType);
    const outcome = await this.files
      .add(agencyId, { postId, purpose: kind, ...prepared, ...put }, actor)
      .catch(async (error: unknown) => {
        await this.storage.removeQuietly([put.key]);
        throw error;
      });
    if (outcome !== "added") await this.storage.removeQuietly([put.key]);
    if (outcome === "gone") throw notFound();
    if (outcome === "full") throw new ConflictException("This list is full");
    onRollback?.(() => this.storage.removeQuietly([put.key]));
    return this.posts.get(agencyId, user, postId);
  }

  async remove(
    agencyId: string,
    user: UserRow,
    postId: string,
    fileId: string,
    actor: Actor,
  ): Promise<Post> {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.posts.visible(agencyId, viewer, postId);
    const file = record.files.find(({ id }) => id === fileId);
    if (!file) throw notFound();
    allowChange(viewer, record, file.purpose);
    const key = await this.files.remove(agencyId, postId, fileId, actor);
    if (!key) throw notFound();
    await this.storage.removeQuietly([key]);
    return this.posts.get(agencyId, user, postId);
  }

  async download(
    agencyId: string,
    user: UserRow,
    fileId: string,
  ): Promise<{ file: ContentFileRow; bytes: Buffer }> {
    const viewer = await this.viewers.of(agencyId, user);
    const file = isUuid(fileId) ? await this.files.findVisible(agencyId, viewer, fileId) : null;
    const bytes = file ? await this.storage.read(file.storageKey) : null;
    if (!file || !bytes) throw notFound();
    return { file, bytes };
  }

  private async changeable(agencyId: string, user: UserRow, postId: string, kind: ContentFileKind) {
    const viewer = await this.viewers.staff(agencyId, user);
    allowChange(viewer, await this.posts.visible(agencyId, viewer, postId), kind);
  }
}

/** Whoever edits the whole post, and a teammate given this list while their inputs are open. */
function allowChange(viewer: StaffViewer, record: PostRecord, kind: ContentFileKind) {
  if (canEditPost(viewer, factsOf(record))) return;
  const part = record.teammates.find((mate) => mate.id === viewer.id);
  if (!part) throw new ForbiddenException("You can't edit this post");
  if (!part.inputs.includes(kind)) throw ownPartError({ refusal: "not_given" }, "post");
  if (postInputLock(record.post)) throw ownPartError({ refusal: "locked" }, "post");
}

const isImageKind = (kind: ContentFileKind) =>
  (CONTENT_IMAGE_KINDS as readonly ContentFileKind[]).includes(kind);

/** Images are re-encoded so only pixels are kept; documents keep their bytes once their type is known. */
async function prepare(kind: ContentFileKind, upload: Upload): Promise<Prepared> {
  if (isImageKind(kind)) {
    const image = await toStoredImage(upload.bytes);
    const base = cleanFileName(upload.name, "image").replace(/\.[^.]*$/, "");
    return {
      bytes: image.content,
      name: `${base || "image"}.webp`,
      contentType: image.contentType,
    };
  }
  const document = sniffDocument(upload.bytes, upload.name);
  return {
    bytes: upload.bytes,
    name: cleanFileName(upload.name, `file.${document.extension}`),
    contentType: document.contentType,
  };
}
