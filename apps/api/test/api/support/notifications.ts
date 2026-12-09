/* Records notifications straight through the recorder, for tests that need some to read. */
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { agencyBySubdomain, type AgencyRow, type Db } from "@cpsdesk/db";
import { DB } from "../../../src/core/database/database.module";
import { NotificationRecorder } from "../../../src/modules/notifications/record/notification-recorder";

export async function agencyRowOf(
  app: NestFastifyApplication,
  subdomain: string,
): Promise<AgencyRow> {
  const agency = await agencyBySubdomain(app.get<Db>(DB), subdomain);
  if (!agency) throw new Error(`No agency ${subdomain}`);
  return agency;
}

export const recorderOf = (app: NestFastifyApplication) => app.get(NotificationRecorder);
