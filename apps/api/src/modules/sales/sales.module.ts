import { Module } from "@nestjs/common";
import { DemoRequestIntakeController } from "./intake/intake.controller";
import { NewDemoRequestsSource } from "./requests/new-requests.source";
import { DemoRequestsController } from "./requests/requests.controller";
import { DemoRequestsRepository } from "./requests/requests.repository";
import { DemoRequestsService } from "./requests/requests.service";

/** The sales desk, a server of its own. Everywhere else its routes answer 404. */
@Module({
  controllers: [DemoRequestIntakeController, DemoRequestsController],
  providers: [DemoRequestsRepository, DemoRequestsService, NewDemoRequestsSource],
  exports: [NewDemoRequestsSource],
})
export class SalesModule {}
