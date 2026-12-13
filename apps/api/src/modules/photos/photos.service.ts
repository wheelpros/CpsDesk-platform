import { createHash } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type { MyPhoto } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { toProfilePhoto } from "./photo-image";
import { photoUrlOf } from "./photo-url";
import { PhotosRepository, type PhotoOwner, type PhotoRow } from "./photos.repository";

@Injectable()
export class PhotosService {
  constructor(private readonly photos: PhotosRepository) {}

  async upload(agencyId: string, user: UserRow, upload: Buffer, actor: Actor): Promise<MyPhoto> {
    const photo = await toProfilePhoto(upload);
    const sha256 = createHash("sha256").update(photo.content).digest("hex");
    await this.photos.save(agencyId, user.id, { ...photo, sha256 }, actor);
    return { photoUrl: photoUrlOf(user.id, sha256) };
  }

  async remove(agencyId: string, user: UserRow, actor: Actor): Promise<MyPhoto> {
    await this.photos.remove(agencyId, user.id, actor);
    return { photoUrl: null };
  }

  /**
   * Staff see everyone's photo. A client sees their own company's people and
   * the agency's staff, never another client's.
   */
  async forViewer(agencyId: string, viewer: UserRow, userId: string): Promise<PhotoRow> {
    const found = isUuid(userId) ? await this.photos.find(agencyId, userId) : null;
    if (!found || !mayView(viewer, found.owner)) throw notFound();
    return found.photo;
  }
}

function mayView(viewer: UserRow, owner: PhotoOwner): boolean {
  if (viewer.kind === "staff" || owner.kind === "staff") return true;
  return owner.clientAccountId === viewer.clientAccountId;
}
