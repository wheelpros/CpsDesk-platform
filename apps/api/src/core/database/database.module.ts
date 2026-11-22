import { Global, Inject, Module, type OnApplicationShutdown } from "@nestjs/common";
import { createDb, type Db, type Pool } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../config";

export const DB = Symbol("DB");
const POOL = Symbol("POOL");

@Global()
@Module({
  providers: [
    {
      provide: POOL,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => createDb(config.DATABASE_URL),
    },
    { provide: DB, inject: [POOL], useFactory: (handle: { db: Db }) => handle.db },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(POOL) private readonly handle: { pool: Pool }) {}

  async onApplicationShutdown() {
    await this.handle.pool.end();
  }
}
