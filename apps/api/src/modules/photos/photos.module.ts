import { Module } from "@nestjs/common";
import { PhotosController } from "./photos.controller";
import { PhotosRepository } from "./photos.repository";
import { PhotosService } from "./photos.service";

@Module({
  controllers: [PhotosController],
  providers: [PhotosService, PhotosRepository],
})
export class PhotosModule {}
