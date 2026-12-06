import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Put } from "@nestjs/common";
import {
  pushSubscriptionSchema,
  pushUnsubscribeSchema,
  type PushKey,
  type PushSubscriptionInput,
  type PushUnsubscribe,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../../core/auth/session.service";
import { ZodPipe } from "../../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../../core/tenancy/tenant.guard";
import { PushSubscriptionsService } from "./push-subscriptions.service";

/** This browser asking for, or giving up, push notifications of new messages. */
@Controller("messages/push")
export class PushController {
  constructor(private readonly push: PushSubscriptionsService) {}

  @Get("key")
  key(@CurrentAgency() agency: AgencyRow, @CurrentSession() auth: ActiveSession): Promise<PushKey> {
    return this.push.key(agency.id, auth.user);
  }

  @Put("subscription")
  @HttpCode(HttpStatus.NO_CONTENT)
  subscribe(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Body(new ZodPipe(pushSubscriptionSchema)) input: PushSubscriptionInput,
  ): Promise<void> {
    return this.push.subscribe(agency.id, auth.user, input);
  }

  @Delete("subscription")
  @HttpCode(HttpStatus.NO_CONTENT)
  unsubscribe(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Body(new ZodPipe(pushUnsubscribeSchema)) input: PushUnsubscribe,
  ): Promise<void> {
    return this.push.unsubscribe(agency.id, auth.user, input.endpoint);
  }
}
