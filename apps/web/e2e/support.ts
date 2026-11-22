const WEB_PORT = 5173;

/** Seeded by `pnpm db:seed` for local and CI databases only. */
export const DEMO_PASSWORD = process.env.SEED_PASSWORD || "demo-password-1";

export const agencyUrl = (subdomain: string, path = "/") =>
  `http://${subdomain}.cpsdesk.localhost:${WEB_PORT}${path}`;

export const directorOf = (subdomain: string) => `director@${subdomain}.test`;

export const sessionFile = (subdomain: string) => `e2e/.auth/${subdomain}.json`;
