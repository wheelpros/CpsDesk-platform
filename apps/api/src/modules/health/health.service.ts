import { Injectable } from "@nestjs/common";
import type { Health } from "@cpsdesk/contracts";
import { HealthRepository } from "./health.repository";

@Injectable()
export class HealthService {
  constructor(private readonly repository: HealthRepository) {}

  async check(): Promise<Health> {
    const database = await this.repository.ping().then(
      () => "up" as const,
      () => "down" as const,
    );
    return { status: "ok", database };
  }
}
