import { Module, type DynamicModule } from "@nestjs/common";
import {
  APP_CONFIG,
  directGoogleConfig,
  sharedGoogleConfig,
  type AppConfig,
} from "../../../config";
import { GoogleController } from "./google.controller";
import { GoogleLoginsRepository } from "./google-logins.repository";
import { GoogleSignInService } from "./google-sign-in.service";
import { DirectGoogleProvider, IDENTITY_PROVIDER, type IdentityProvider } from "./google-identity";
import { SharedGoogleProvider } from "./shared-google-provider";
import { TwoStepModule } from "../two-step/two-step.module";

/** A provider that refuses everything, for when Google sign-in isn't configured. */
const disabledProvider: IdentityProvider = {
  authorizationUrl: () => {
    throw new Error("Google sign-in is not configured");
  },
  exchange: () => Promise.reject(new Error("Google sign-in is not configured")),
};

function providerFor(config: AppConfig): IdentityProvider {
  const shared = sharedGoogleConfig(config);
  if (shared) return new SharedGoogleProvider(shared);
  const direct = directGoogleConfig(config);
  return direct ? new DirectGoogleProvider(direct) : disabledProvider;
}

@Module({})
export class GoogleModule {
  /** identityProvider replaces Google itself; tests pass a stand-in. */
  static register(identityProvider?: IdentityProvider): DynamicModule {
    return {
      module: GoogleModule,
      imports: [TwoStepModule],
      controllers: [GoogleController],
      providers: [
        GoogleSignInService,
        GoogleLoginsRepository,
        identityProvider
          ? { provide: IDENTITY_PROVIDER, useValue: identityProvider }
          : {
              provide: IDENTITY_PROVIDER,
              inject: [APP_CONFIG],
              useFactory: providerFor,
            },
      ],
    };
  }
}
