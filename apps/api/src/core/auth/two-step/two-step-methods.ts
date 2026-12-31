import { Inject, Injectable } from "@nestjs/common";
import type { TwoStepMethod } from "@cpsdesk/contracts";
import { isDirector } from "@cpsdesk/permissions";
import { APP_CONFIG, type AppConfig } from "../../../config";
import type { UserRow } from "../sessions/sessions.repository";
import type { TwoStepSettings } from "./two-step-settings.repository";

type Person = Pick<UserRow, "kind" | "role">;

/**
 * Where a person's codes may come from, the recommended one first. A password
 * reset reaches the same inbox as an emailed code, so whoever reads the inbox
 * holds both steps. The Director can change everything in an agency, so theirs
 * needs the app. The sales desk keeps no agency's work, and its owner chose
 * emailed codes alone.
 */
@Injectable()
export class TwoStepMethods {
  constructor(@Inject(APP_CONFIG) private readonly config: Pick<AppConfig, "SALES_DESK">) {}

  choicesFor(person: Person): TwoStepMethod[] {
    if (this.config.SALES_DESK) return ["email"];
    return isDirector(person) ? ["app"] : ["app", "email"];
  }

  /** Null for nothing set up, and for a method the person may no longer use. */
  accepted(person: Person, settings: TwoStepSettings | null): TwoStepSettings | null {
    return settings && this.choicesFor(person).includes(settings.method) ? settings : null;
  }
}
