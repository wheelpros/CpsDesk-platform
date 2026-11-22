// Another port lets a second copy of the app run beside a dev server already on 5173.
const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 5173);

/** Seeded by `pnpm db:seed` for local and CI databases only. */
export const DEMO_PASSWORD = process.env.SEED_PASSWORD || "demo-password-1";

export const agencyUrl = (subdomain: string, path = "/") =>
  `http://${subdomain}.cpsdesk.localhost:${WEB_PORT}${path}`;

export const directorOf = (subdomain: string) => `director@${subdomain}.test`;

export const sessionFile = (subdomain: string) => `e2e/.auth/${subdomain}.json`;

const MAILPIT_API = process.env.MAILPIT_API ?? "http://127.0.0.1:8025/api/v1";

/** The newest email Mailpit holds for an address, waiting for it to arrive. */
export async function latestEmailTo(
  request: import("@playwright/test").APIRequestContext,
  address: string,
  after: Date,
): Promise<{ subject: string; text: string }> {
  for (let attempt = 0; attempt < 40; attempt++) {
    const search = await request.get(`${MAILPIT_API}/search`, {
      params: { query: `to:"${address}"`, limit: 1 },
    });
    const [latest] = (await search.json()).messages as { ID: string; Created: string }[];
    if (latest && new Date(latest.Created) >= after) {
      const message = await (await request.get(`${MAILPIT_API}/message/${latest.ID}`)).json();
      return { subject: message.Subject, text: message.Text };
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`no email to ${address}`);
}

/** The link in an email, as a path on the agency's own address. */
export const linkIn = (text: string) => {
  const url = /https?:\/\/\S+#token=[\w-]{43}/.exec(text)?.[0];
  if (!url) throw new Error("no link in the email");
  return url;
};

/**
 * The portal starts in the browser's language, and the test browser is
 * English. On the Arabic demo agency it browses the way that agency's
 * visitors do, in Arabic. locale.spec.ts checks the browser's language itself.
 */
export async function browseLikeAgencyVisitors(context: import("@playwright/test").BrowserContext) {
  await context.addInitScript(() => {
    if (!location.hostname.startsWith("beta.")) return;
    Object.defineProperty(navigator, "languages", { get: () => ["ar-EG", "ar"] });
    Object.defineProperty(navigator, "language", { get: () => "ar-EG" });
  });
}
