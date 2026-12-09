import { Module } from "@nestjs/common";
import { AuditController } from "./audit.controller";
import { AuditFiltersRepository } from "./audit-filters.repository";
import { AuditRepository } from "./audit.repository";
import { AuditService } from "./audit.service";
import { AuditRetentionRepository } from "./retention/audit-retention.repository";
import { AuditRetentionService } from "./retention/audit-retention.service";

@Module({
  controllers: [AuditController],
  providers: [
    AuditService,
    AuditRepository,
    AuditFiltersRepository,
    AuditRetentionService,
    AuditRetentionRepository,
  ],
})
export class AuditModule {}
