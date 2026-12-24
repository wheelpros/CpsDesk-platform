import { Module } from "@nestjs/common";
import { ClientsModule } from "../clients/clients.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { AnswerFilesRepository } from "./answer/answer-files.repository";
import { MyFormsController } from "./answer/my-forms.controller";
import { MyFormsRepository } from "./answer/my-forms.repository";
import { MyFormsService } from "./answer/my-forms.service";
import { SubmissionsRepository } from "./answer/submissions.repository";
import { FormDeletionRepository } from "./build/form-deletion.repository";
import { FormWritesRepository } from "./build/form-writes.repository";
import { FormsController } from "./build/forms.controller";
import { FormsRepository } from "./build/forms.repository";
import { FormsService } from "./build/forms.service";
import { FormsViewerService } from "./forms-viewer";
import { FormNotifier } from "./notify/form-notifier";
import { FormRecipientsRepository } from "./notify/form-recipients.repository";
import { ClientFormsController } from "./profile/client-forms.controller";
import { ClientFormsRepository } from "./profile/client-forms.repository";
import { ClientFormsService } from "./profile/client-forms.service";
import { FormResponsesController } from "./responses/form-responses.controller";
import { FormResponsesRepository } from "./responses/form-responses.repository";
import { FormResponsesService } from "./responses/form-responses.service";
import { FormReviewController } from "./review/form-review.controller";
import { FormReviewService } from "./review/form-review.service";

/** Forms staff build for a client, a reviewer releases and the client's company answers once. */
@Module({
  imports: [ClientsModule, NotificationsModule],
  controllers: [
    FormsController,
    FormReviewController,
    FormResponsesController,
    MyFormsController,
    ClientFormsController,
  ],
  exports: [FormNotifier, FormReviewService, FormResponsesService, FormsService, MyFormsService],
  providers: [
    FormsViewerService,
    FormsRepository,
    FormWritesRepository,
    FormDeletionRepository,
    FormsService,
    FormReviewService,
    FormResponsesRepository,
    FormResponsesService,
    MyFormsRepository,
    SubmissionsRepository,
    AnswerFilesRepository,
    MyFormsService,
    FormRecipientsRepository,
    FormNotifier,
    ClientFormsRepository,
    ClientFormsService,
  ],
})
export class FormsModule {}
