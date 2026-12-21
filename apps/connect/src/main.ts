import pg from "pg";
import { Redis } from "ioredis";
import { readConfig } from "./config.js";
import { server } from "./server.js";

const env = readConfig(process.env);
const pool = new pg.Pool({
  connectionString: env.CONNECT_DATABASE_URL,
  max: 12,
  connectionTimeoutMillis: 1500,
  statement_timeout: 2500,
  lock_timeout: 1500,
  idle_in_transaction_session_timeout: 10000,
});
pool.on("error", () => console.error("Gateway database unavailable"));
const redis = new Redis(env.CONNECT_REDIS_URL, {
  maxRetriesPerRequest: 1,
  commandTimeout: 1500,
  connectTimeout: 1500,
  enableOfflineQueue: false,
});
redis.on("error", () => console.error("Gateway cache unavailable"));
const app = server({
  pool,
  redis,
  key: env.CONNECT_ENCRYPTION_KEY,
  challenge: env.CONNECT_OPENAI_CHALLENGE,
  trustedProxy: env.CONNECT_TRUSTED_PROXY,
});
app.addHook("onClose", async () => {
  redis.disconnect();
  await pool.end();
});
for (const signal of ["SIGTERM", "SIGINT"] as const) process.once(signal, () => void app.close());
await app.listen({ host: "0.0.0.0", port: env.CONNECT_PORT });
