import { Inject, Injectable } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../../config";
import type { ShellCountSource, ShellViewer } from "../../shell/shell-counts";
import { DemoRequestsRepository } from "./requests.repository";

/** The Demo requests badge: the ones nobody has followed up yet. */
@Injectable()
export class NewDemoRequestsSource implements ShellCountSource {
  readonly key = "demoRequests";

  constructor(
    private readonly requests: DemoRequestsRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async count({ agencyId, holds }: ShellViewer): Promise<number | undefined> {
    if (!this.config.SALES_DESK || !holds.has("settings.manage")) return undefined;
    return this.requests.countNew(agencyId);
  }
}
