import { Module } from "@nestjs/common";
import { ClientsModule } from "../clients/clients.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { LibraryAudienceController } from "./audience/library-audience.controller";
import { LibraryAudienceRepository } from "./audience/library-audience.repository";
import { LibraryAudienceService } from "./audience/library-audience.service";
import { LibraryPeopleService } from "./audience/library-people.service";
import { SharedFilesController } from "./client/shared-files.controller";
import { SharedFilesRepository } from "./client/shared-files.repository";
import { SharedFilesService } from "./client/shared-files.service";
import { FileContentController } from "./content/file-content.controller";
import { FileContentService } from "./content/file-content.service";
import { LibraryFilesController } from "./files/library-files.controller";
import { LibraryFilesRepository } from "./files/library-files.repository";
import { LibraryFilesService } from "./files/library-files.service";
import { LibraryFoldersController } from "./folders/library-folders.controller";
import { LibraryFoldersRepository } from "./folders/library-folders.repository";
import { LibraryFoldersService } from "./folders/library-folders.service";
import { LibraryViewerService } from "./library-viewer";
import { ShareNotifier } from "./notify/share-notifier";
import { ClientFilesController } from "./profile/client-files.controller";
import { ClientFilesRepository } from "./profile/client-files.repository";
import { ClientFilesService } from "./profile/client-files.service";
import { LibraryFileWritesRepository } from "./files/library-file-writes.repository";

/** The Files library: private files, shared with the team and with clients. */
@Module({
  imports: [ClientsModule, NotificationsModule],
  controllers: [
    LibraryAudienceController,
    LibraryFoldersController,
    LibraryFilesController,
    FileContentController,
    SharedFilesController,
    ClientFilesController,
  ],
  exports: [SharedFilesService, LibraryFilesService, LibraryFoldersService, LibraryAudienceService],
  providers: [
    LibraryViewerService,
    LibraryFilesRepository,
    LibraryFileWritesRepository,
    LibraryFilesService,
    LibraryFoldersRepository,
    LibraryFoldersService,
    LibraryAudienceRepository,
    LibraryAudienceService,
    LibraryPeopleService,
    ShareNotifier,
    SharedFilesRepository,
    SharedFilesService,
    ClientFilesRepository,
    ClientFilesService,
    FileContentService,
  ],
})
export class LibraryModule {}
