import { Module } from "@nestjs/common";
import { AuditController } from "./audit.controller";
import { AuditFiltersRepository } from "./history/audit-filters.repository";
import { AuditReferencesRepository } from "./history/audit-references.repository";
import { AuditRepository } from "./history/audit.repository";
import { AuditService } from "./audit.service";
import { AuditRetentionRepository } from "./retention/audit-retention.repository";
import { AuditRetentionService } from "./retention/audit-retention.service";

@Module({
  controllers: [AuditController],
  exports: [AuditService],
  providers: [
    AuditService,
    AuditRepository,
    AuditReferencesRepository,
    AuditFiltersRepository,
    AuditRetentionService,
    AuditRetentionRepository,
  ],
})
export class AuditModule {}
