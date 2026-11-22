import { Global, Module, type DynamicModule } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import type { IdentityProvider } from "./google/google-identity";
import { GoogleModule } from "./google/google.module";
import { SessionService } from "./session.service";
import { SessionsRepository } from "./sessions.repository";

@Global()
@Module({})
export class AuthModule {
  static register(identityProvider?: IdentityProvider): DynamicModule {
    return {
      module: AuthModule,
      imports: [GoogleModule.register(identityProvider)],
      controllers: [AuthController],
      providers: [AuthService, SessionService, SessionsRepository],
      exports: [SessionService],
    };
  }
}
