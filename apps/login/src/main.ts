import { GoogleClient } from "@cpsdesk/google-identity";
import { readConfig } from "./config.js";
import { server } from "./server.js";

const env = readConfig(process.env);
const app = server({
  publicUrl: env.LOGIN_PUBLIC_URL,
  google: new GoogleClient({
    clientId: env.LOGIN_GOOGLE_CLIENT_ID,
    clientSecret: env.LOGIN_GOOGLE_CLIENT_SECRET,
    redirectUri: `${env.LOGIN_PUBLIC_URL}/callback`,
  }),
  portals: env.LOGIN_PORTALS,
  trustedProxy: env.LOGIN_TRUSTED_PROXY,
});
for (const signal of ["SIGTERM", "SIGINT"] as const) process.once(signal, () => void app.close());
await app.listen({ host: "0.0.0.0", port: env.LOGIN_PORT });
