import { Injectable } from "@nestjs/common";
import { PHOTO_MAX_UPLOAD_BYTES } from "@cpsdesk/contracts";
import { change, requireChange } from "../mcp/changes/change";
import { toProfilePhoto } from "./photo-image";
import { PhotosService } from "./photos.service";

@Injectable()
export class PhotoChanges {
  constructor(private readonly photos: PhotosService) {}
  tools() {
    return [
      change(
        "set_my_photo",
        "Replace your own profile photo.",
        async ({ agency, user, actor }, { imageUrl }) => ({
          state: await this.photos.currentHash(agency.id, user.id),
          image: { url: imageUrl, limit: PHOTO_MAX_UPLOAD_BYTES, convert: toProfilePhoto },
          apply: async ({ image }) => {
            requireChange(image);
            await this.photos.savePhoto(agency.id, user, image, actor);
            return user.id;
          },
        }),
      ),
    ];
  }
}
