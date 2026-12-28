import { NotFoundException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import type { AgencyRow } from "@cpsdesk/db";
import type { AppConfig } from "../../../../src/config";
import type { AuthService } from "../../../../src/core/auth/auth.service";
import type { ActiveSession } from "../../../../src/core/auth/sessions/session.service";
import type { DemoAccountsRepository } from "../../../../src/modules/demo/accounts/accounts.repository";
import type { DemoCopiesRepository } from "../../../../src/modules/demo/copies/copies.repository";
import { DemoAccountsService } from "../../../../src/modules/demo/accounts/accounts.service";

const untouchable = new Proxy(
  {},
  {
    get: () => {
      throw new Error("must not be called outside demo mode");
    },
  },
);

describe("DemoAccountsService outside demo mode", () => {
  const service = new DemoAccountsService(
    untouchable as DemoAccountsRepository,
    untouchable as AuthService,
    untouchable as DemoCopiesRepository,
    { DEMO_MODE: false } as AppConfig,
  );
  const actor = { userId: null, via: "browser" as const, ipAddress: null, requestId: null };

  const browser = { userAgent: null, deviceToken: null };

  it("hides the account list", async () => {
    await expect(service.list({} as AgencyRow)).rejects.toThrow(NotFoundException);
  });

  it("refuses to switch before looking anything up", async () => {
    await expect(
      service.switchTo({} as AgencyRow, {} as ActiveSession, "user", browser, actor),
    ).rejects.toThrow(NotFoundException);
  });
});
