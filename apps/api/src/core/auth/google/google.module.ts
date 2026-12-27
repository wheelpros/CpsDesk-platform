import { Module, type DynamicModule } from "@nestjs/common";
import { APP_CONFIG, googleConfig, type AppConfig } from "../../../config";
import { GoogleController } from "./google.controller";
import { GoogleLoginsRepository } from "./google-logins.repository";
import { GoogleSignInService } from "./google-sign-in.service";
import { DirectGoogleProvider, IDENTITY_PROVIDER, type IdentityProvider } from "./google-identity";
import { TwoStepModule } from "../two-step/two-step.module";

/** A provider that refuses everything, for when Google sign-in isn't configured. */
const disabledProvider: IdentityProvider = {
  authorizationUrl: () => {
    throw new Error("Google sign-in is not configured");
  },
  exchange: () => Promise.reject(new Error("Google sign-in is not configured")),
};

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
              useFactory: (config: AppConfig): IdentityProvider => {
                const google = googleConfig(config);
                return google ? new DirectGoogleProvider(google) : disabledProvider;
              },
            },
      ],
    };
  }
}
