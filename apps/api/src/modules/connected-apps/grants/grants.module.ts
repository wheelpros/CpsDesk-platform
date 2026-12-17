import { AccessCatalog } from "../../oauth/access-catalog";
import { Module } from "@nestjs/common";
import { GrantsRepository } from "./grants.repository";
import { RefusalsRepository } from "./refusals.repository";

@Module({
  providers: [AccessCatalog, GrantsRepository, RefusalsRepository],
  exports: [GrantsRepository, RefusalsRepository],
})
export class GrantsModule {}
