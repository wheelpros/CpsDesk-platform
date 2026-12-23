import { NotFoundException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import type { AgencyRow } from "@cpsdesk/db";
import type { AppConfig } from "../../../../src/config";
import type { AuthService } from "../../../../src/core/auth/auth.service";
import type { ActiveSession } from "../../../../src/core/auth/sessions/session.service";
import type { DemoRepository } from "../../../../src/modules/demo/demo.repository";
import { DemoService } from "../../../../src/modules/demo/demo.service";

const untouchable = new Proxy(
  {},
  {
    get: () => {
      throw new Error("must not be called outside demo mode");
    },
  },
);

describe("DemoService outside demo mode", () => {
  const service = new DemoService(
    untouchable as DemoRepository,
    untouchable as AuthService,
    { DEMO_MODE: false } as AppConfig,
  );
  const actor = { userId: null, via: "browser" as const, ipAddress: null, requestId: null };

  const browser = { userAgent: null, deviceToken: null };

  it("hides the account list", async () => {
    await expect(service.list("agency")).rejects.toThrow(NotFoundException);
  });

  it("refuses to switch before looking anything up", async () => {
    await expect(
      service.switchTo({} as AgencyRow, {} as ActiveSession, "user", browser, actor),
    ).rejects.toThrow(NotFoundException);
  });
});
