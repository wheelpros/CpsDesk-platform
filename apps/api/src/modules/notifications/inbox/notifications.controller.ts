import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import {
  notificationsQuerySchema,
  readAllSchema,
  type NotificationItem,
  type NotificationPage,
  type NotificationsQuery,
  type ReadAll,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { NotificationsService } from "./notifications.service";

@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(notificationsQuerySchema)) query: NotificationsQuery,
  ): Promise<NotificationPage> {
    return this.notifications.page(agency.id, session.user, query);
  }

  @Get(":id")
  one(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<NotificationItem> {
    return this.notifications.one(agency.id, session.user, id);
  }

  @Post("read-all")
  @HttpCode(HttpStatus.NO_CONTENT)
  readAll(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(readAllSchema)) input: ReadAll,
  ): Promise<void> {
    return this.notifications.readAll(agency.id, session.user, input);
  }

  @Post(":id/read")
  @HttpCode(HttpStatus.NO_CONTENT)
  read(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<void> {
    return this.notifications.setRead(agency.id, session.user, id, true);
  }

  @Post(":id/unread")
  @HttpCode(HttpStatus.NO_CONTENT)
  unread(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<void> {
    return this.notifications.setRead(agency.id, session.user, id, false);
  }
}
