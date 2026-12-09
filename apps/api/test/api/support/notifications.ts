/* Records notifications straight through the recorder, for tests that need some to read. */
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { NotificationRecorder } from "../../../src/modules/notifications/record/notification-recorder";

export const recorderOf = (app: NestFastifyApplication) => app.get(NotificationRecorder);
