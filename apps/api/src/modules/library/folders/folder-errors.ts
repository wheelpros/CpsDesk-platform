import { ConflictException } from "@nestjs/common";

export const folderExists = () =>
  new ConflictException({
    code: "folder_exists",
    message: "You already have a folder with this name",
  });
