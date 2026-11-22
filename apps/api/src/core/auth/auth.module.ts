import { Global, Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { SessionService } from "./session.service";
import { SessionsRepository } from "./sessions.repository";

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, SessionService, SessionsRepository],
  exports: [SessionService],
})
export class AuthModule {}
