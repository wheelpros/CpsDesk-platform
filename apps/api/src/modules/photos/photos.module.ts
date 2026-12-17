import { Module } from "@nestjs/common";
import { CompanyLogosController } from "./company-logos.controller";
import { CompanyLogosRepository } from "./company-logos.repository";
import { PhotosController } from "./photos.controller";
import { PhotosRepository } from "./photos.repository";
import { PhotosService } from "./photos.service";

@Module({
  controllers: [PhotosController, CompanyLogosController],
  exports: [PhotosService],
  providers: [PhotosService, PhotosRepository, CompanyLogosRepository],
})
export class PhotosModule {}
