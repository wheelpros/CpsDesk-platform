import type { FactoryProvider } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../../../config";
import { TwoStepVault } from "./two-step-vault";

/** Null where two-step sign-in is off: on demo sites, whose accounts are shared, and without a key locally. */
export const TWO_STEP_VAULT = Symbol("TWO_STEP_VAULT");

export const twoStepVaultProvider: FactoryProvider<TwoStepVault | null> = {
  provide: TWO_STEP_VAULT,
  inject: [APP_CONFIG],
  useFactory: ({ DEMO_MODE, TWO_STEP_SECRET }: AppConfig) =>
    TWO_STEP_SECRET && !DEMO_MODE ? new TwoStepVault(TWO_STEP_SECRET) : null,
};
