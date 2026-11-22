import { Module } from "@nestjs/common";
import { SignUpController } from "./sign-up.controller";
import { SignUpRepository } from "./sign-up.repository";
import { SignUpService } from "./sign-up.service";

@Module({
  controllers: [SignUpController],
  providers: [SignUpService, SignUpRepository],
})
export class SignUpModule {}
