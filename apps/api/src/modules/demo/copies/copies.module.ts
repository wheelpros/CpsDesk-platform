import { Module } from "@nestjs/common";
import { DemoCopiesRepository } from "./copies.repository";

/** On its own, so the agency's profile and the guard on every route can ask about copies. */
@Module({ providers: [DemoCopiesRepository], exports: [DemoCopiesRepository] })
export class DemoCopiesModule {}
