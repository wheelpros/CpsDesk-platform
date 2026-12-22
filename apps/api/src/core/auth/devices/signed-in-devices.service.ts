import { Inject, Injectable } from "@nestjs/common";
import type { SignedInDevicePage } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { isUuid, notFound } from "../../http/not-found";
import { pageFrom } from "../../http/paging";
import type { ActiveSession } from "../sessions/session.service";
import { describeBrowser } from "./describe-browser";
import { SignedInDevicesRepository } from "./signed-in-devices.repository";

@Injectable()
export class SignedInDevicesService {
  constructor(
    private readonly devices: SignedInDevicesRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async page(agencyId: string, auth: ActiveSession, page: number): Promise<SignedInDevicePage> {
    this.refuseOnDemo();
    const { rows, total } = await this.devices.page(agencyId, auth.user.id, page);
    const items = rows.map(({ userAgent, signedInAt, lastSeenAt, ...row }) => ({
      ...row,
      ...describeBrowser(userAgent),
      signedInAt: signedInAt.toISOString(),
      lastSeenAt: lastSeenAt.toISOString(),
      isCurrent: row.id === auth.session.id,
    }));
    return pageFrom(items, total, page);
  }

  async signOut(agencyId: string, auth: ActiveSession, id: string, actor: Actor): Promise<void> {
    this.refuseOnDemo();
    if (!isUuid(id) || !(await this.devices.signOut(agencyId, auth.user.id, id, actor)))
      throw notFound();
  }

  /** A demo account is shared, so its devices belong to other visitors. */
  private refuseOnDemo() {
    if (this.config.DEMO_MODE) throw notFound();
  }
}
