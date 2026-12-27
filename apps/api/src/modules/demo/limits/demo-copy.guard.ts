import { Inject, Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { apiRequestOf } from "../../../core/http/api-request";
import { notFound } from "../../../core/http/not-found";
import { DemoCopiesRepository } from "../copies/copies.repository";
import { mayBeCopy } from "../demo-site";
import { demoEnded, notInDemo } from "./demo-errors";
import { ruleFor } from "./demo-rules";

/**
 * Keeps a visitor's copy within its limits, after every other guard. It
 * refuses whatever nobody has approved, so a new route is closed in copies
 * until it is put on the list. Any other agency passes untouched.
 */
@Injectable()
export class DemoCopyGuard implements CanActivate {
  constructor(
    private readonly copies: DemoCopiesRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = apiRequestOf(context);
    if (!request.agency || !mayBeCopy(this.config, request.agency)) return true;
    const copy = await this.copies.find(request.agency.id);
    if (!copy) return true;

    const isSignedIn = Boolean(request.auth);
    const rule = ruleFor(request.method, request.routeOptions.url, isSignedIn);
    if (rule.kind === "open") return true;
    if (copy.endsAt <= new Date()) throw demoEnded();
    // A form with a file, whichever route it is sent to.
    if (rule.kind === "refused" || request.isMultipart()) throw notInDemo();
    // A public form's link is for the visitor alone: to anyone else there is no such page.
    if (!isSignedIn) throw notFound();

    if (rule.kind === "counted") request.demoCount = rule;
    await this.copies.touch(copy);
    return true;
  }
}
