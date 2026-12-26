import { Module } from "@nestjs/common";
import { ClientsModule } from "../clients/clients.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { AssignmentNotifier } from "./notify/assignment-notifier";
import { ApprovalNotifier } from "./notify/approval-notifier";
import { ApprovalRecipientsRepository } from "./notify/approval-recipients.repository";
import { ApprovalController } from "./approval/approval.controller";
import { ApprovalRepository } from "./approval/approval.repository";
import { ApprovalService } from "./approval/approval.service";
import { PostGoingLiveRepository } from "./going-live/post-going-live.repository";
import { PostGoingLiveService } from "./going-live/post-going-live.service";
import { PublishedNotifier } from "./notify/published-notifier";
import { ContentPeopleRepository } from "./content-people.repository";
import { ContentViewerService } from "./content-viewer";
import { ContentFilesController } from "./files/content-files.controller";
import { ContentFilesRepository } from "./files/content-files.repository";
import { ContentFilesService } from "./files/content-files.service";
import { OwnEstimateRepository } from "./posts/own-part/own-estimate.repository";
import { OwnPartController } from "./posts/own-part/own-part.controller";
import { OwnPartRepository } from "./posts/own-part/own-part.repository";
import { OwnPartService } from "./posts/own-part/own-part.service";
import { PostWritesRepository } from "./posts/post-writes.repository";
import { PostsController } from "./posts/posts.controller";
import { PostsRepository } from "./posts/posts.repository";
import { PostChecks } from "./posts/post-checks";
import { PostsService } from "./posts/posts.service";
import { ClientContentController } from "./profile/client-content.controller";
import { ClientContentService } from "./profile/client-content.service";

@Module({
  imports: [ClientsModule, NotificationsModule],
  // Files first: its static "files/:fileId" must not be read as a post id.
  controllers: [
    ContentFilesController,
    ApprovalController,
    PostsController,
    OwnPartController,
    ClientContentController,
  ],
  exports: [ApprovalService, PostChecks, PostsService, OwnPartService, ContentFilesService],
  providers: [
    ApprovalNotifier,
    AssignmentNotifier,
    ApprovalRecipientsRepository,
    ContentViewerService,
    ContentPeopleRepository,
    PostsService,
    PostChecks,
    PostsRepository,
    PostWritesRepository,
    PostGoingLiveService,
    PostGoingLiveRepository,
    PublishedNotifier,
    OwnPartService,
    OwnPartRepository,
    OwnEstimateRepository,
    ApprovalService,
    ApprovalRepository,
    ContentFilesService,
    ContentFilesRepository,
    ClientContentService,
  ],
})
export class ContentModule {}
