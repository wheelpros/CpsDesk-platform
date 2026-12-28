import { Module } from "@nestjs/common";
import { DemoSiteClient } from "./demos/demo-site.client";
import { DemosController } from "./demos/demos.controller";
import { DemosRepository } from "./demos/demos.repository";
import { DemosService } from "./demos/demos.service";
import { DemoLinkMailer } from "./demos/email/demo-link.mailer";
import { DemoRequestIntakeController } from "./intake/intake.controller";
import { NewDemoRequestsSource } from "./requests/new-requests.source";
import { DemoRequestsController } from "./requests/requests.controller";
import { DemoRequestsRepository } from "./requests/requests.repository";
import { DemoRequestsService } from "./requests/requests.service";

/** The sales desk, a server of its own. Everywhere else its routes answer 404. */
@Module({
  controllers: [DemoRequestIntakeController, DemoRequestsController, DemosController],
  providers: [
    DemoRequestsRepository,
    DemoRequestsService,
    DemoLinkMailer,
    DemoSiteClient,
    DemosRepository,
    DemosService,
    NewDemoRequestsSource,
  ],
  exports: [NewDemoRequestsSource],
})
export class SalesModule {}
