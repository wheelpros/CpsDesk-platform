import { Module } from "@nestjs/common";
import { AuditController } from "./audit.controller";
import { AuditFiltersRepository } from "./audit-filters.repository";
import { AuditRepository } from "./audit.repository";
import { AuditService } from "./audit.service";

@Module({
  controllers: [AuditController],
  providers: [AuditService, AuditRepository, AuditFiltersRepository],
})
export class AuditModule {}
