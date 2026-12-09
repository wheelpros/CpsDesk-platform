import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { SignUpController } from "./sign-up.controller";
import { SignUpRepository } from "./sign-up.repository";
import { SignUpService } from "./sign-up.service";

@Module({
  imports: [NotificationsModule],
  controllers: [SignUpController],
  providers: [SignUpService, SignUpRepository],
})
export class SignUpModule {}
