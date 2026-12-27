/*
 * One running API on a fresh Postgres (and optionally Redis) per test file,
 * seeded with the two demo agencies.
 */
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { RedisContainer, type StartedRedisContainer } from "@testcontainers/redis";
import { z } from "zod";
import { newToken } from "../../../src/core/auth/tokens";
import { demoEnv } from "../../../src/modules/demo/demo-env";
import { salesEnv } from "../../../src/modules/sales/sales-env";
import { demoAgencies, createDb, DEMO_PASSWORD, demoEmail, seedDemo } from "@cpsdesk/db";
import { startTestDatabase, type TestDatabase } from "@cpsdesk/db/testing";
import { createApp } from "../../../src/app";
import type { AppConfig, SharedGoogleConfig } from "../../../src/config";
import type { IdentityProvider } from "../../../src/core/auth/google/google-identity";
import { MailService } from "../../../src/core/mail/mail.service";
import type { Mailer, OutgoingMail } from "../../../src/core/mail/mailer";
import { S3ObjectStore } from "../../../src/core/storage/s3-object-store";
import type { ObjectStore } from "../../../src/core/storage/object-store";
import { MemoryObjectStore } from "./memory-object-store";
import { RecordingPushSender } from "./recording-push-sender";
import { S3_ACCESS_KEY, S3_SECRET_KEY, startSeaweedFs } from "./seaweedfs";

/** Keeps every email the API sends, so a test can read the link inside. */
class RecordingMailer implements Mailer {
  readonly sent: OutgoingMail[] = [];
  /** Set to act as a mail server that is down. */
  isDown = false;
  async send(mail: OutgoingMail): Promise<void> {
    if (this.isDown) throw new Error("connect ECONNREFUSED");
    this.sent.push(mail);
  }
  /** The last email to an address. */
  lastTo(address: string): OutgoingMail | undefined {
    return this.sent.findLast((mail) => mail.to === address);
  }
}

const BASE_DOMAIN = "cpsdesk.test";
const siteDefaults = z.object({ ...demoEnv, ...salesEnv }).parse({});
export const hostOf = (subdomain: string) => `${subdomain}.${BASE_DOMAIN}`;

export interface TestApp {
  app: NestFastifyApplication;
  database: TestDatabase;
  config: AppConfig;
  mail: RecordingMailer;
  push: RecordingPushSender;
  /** Where uploads went: SeaweedFS with { s3: true }, otherwise memory. */
  store: ObjectStore;
  /** Resolves once every email the API handed off has been sent. */
  mailSettled: () => Promise<void>;
  close: () => Promise<void>;
}

export async function startTestApp(
  options: {
    coreReads?: boolean;
    staffReads?: boolean;
    changes?: boolean;
    publicInquiries?: boolean;
    images?: boolean;
    shared?: boolean;
    clientAccounts?: boolean;
    adminChanges?: boolean;
    teamForms?: boolean;
    formDeletion?: boolean;
    pageTools?: boolean;
    pilot?: boolean | "multi";
    redis?: boolean;
    rateLimitPerMinute?: number;
    google?: IdentityProvider;
    /** Signs in with Google through a running shared sign-in service instead. */
    sharedGoogle?: SharedGoogleConfig;
    s3?: boolean;
    demo?: boolean;
    /** A demo site that makes private demos under the first agency, with the settings it needs. */
    demoLinks?: Partial<AppConfig>;
    twoStep?: boolean;
    /** The sales desk instead of a portal, with the settings it needs. */
    salesDesk?: Partial<AppConfig>;
  } = {},
): Promise<TestApp> {
  const database = await startTestDatabase();
  const owner = createDb(database.ownerUrl, 1);
  const demo = { ...demoAgencies[0]!, subdomain: "demo" };
  const agencies = options.pilot === "multi" ? [...demoAgencies, demo] : [demo, demoAgencies[1]!];
  await seedDemo(owner.db, undefined, options.pilot ? agencies : demoAgencies);
  await owner.pool.end();

  const redis: StartedRedisContainer | undefined = options.redis
    ? await new RedisContainer("redis:8-alpine").start()
    : undefined;

  const s3 = options.s3 ? await startSeaweedFs() : undefined;

  const config: AppConfig = {
    NODE_ENV: "test",
    MCP_PUBLIC_INQUIRIES: options.publicInquiries,
    MCP_CORE_READS: options.coreReads,
    MCP_IMAGE_LINKS: options.images,
    MCP_CONFIRMED_CHANGES: options.changes,
    MCP_CLIENT_ACCOUNTS: options.clientAccounts,
    MCP_SHARED_CHANGES: options.shared,
    MCP_ADMIN_CHANGES: options.adminChanges,
    MCP_TEAM_FORMS: options.teamForms,
    MCP_FORM_DELETION: options.formDeletion,
    MCP_PAGE_TOOLS: options.pageTools,
    MCP_STAFF_READS: options.staffReads,
    DATABASE_URL: database.appUrl,
    REDIS_URL: redis?.getConnectionUrl(),
    BASE_DOMAIN,
    ...(options.pilot && { MCP_PILOT: true, MCP_COOKIE_SECRET: newToken() }),
    ...(options.pilot === "multi" && { MCP_AGENCIES: ["acme", "beta"] }),
    API_PORT: 0,
    RATE_LIMIT_PER_MINUTE: options.rateLimitPerMinute ?? 10_000,
    SIGN_IN_ATTEMPTS_PER_15_MIN: 10,
    LOG_LEVEL: (process.env.TEST_LOG_LEVEL as AppConfig["LOG_LEVEL"]) ?? "silent",
    TRUST_PROXY: false,
    ...siteDefaults,
    DEMO_MODE: options.demo ?? Boolean(options.demoLinks),
    ...(options.demoLinks && {
      DEMO_LINKS: true,
      DEMO_SUBDOMAIN: demoAgencies[0]!.subdomain,
      ...options.demoLinks,
    }),
    ...(options.salesDesk && { SALES_DESK: true, ...options.salesDesk }),
    TWO_STEP_SECRET: options.twoStep ? newToken() : undefined,
    WEB_URL_TEMPLATE: "https://{subdomain}.cpsdesk.test",
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: 1025,
    SMTP_SECURE: false,
    MAIL_FROM: "no-reply@cpsdesk.test",
    S3_ENDPOINT: s3?.endpoint,
    S3_REGION: "us-east-1",
    S3_ACCESS_KEY,
    S3_SECRET_KEY,
    S3_BUCKET: "cpsdesk-test",
    ...(options.sharedGoogle && {
      GOOGLE_SHARED_URL: options.sharedGoogle.url,
      GOOGLE_SHARED_PORTAL: options.sharedGoogle.portal,
      GOOGLE_SHARED_KEY: options.sharedGoogle.key,
    }),
    ...(options.google && {
      GOOGLE_CLIENT_ID: "test-client",
      GOOGLE_CLIENT_SECRET: "test-secret",
      GOOGLE_REDIRECT_URI: "http://auth.cpsdesk.test/api/auth/google/callback",
    }),
  };
  const mail = new RecordingMailer();
  const push = new RecordingPushSender();
  const store: ObjectStore = s3 ? new S3ObjectStore(config) : new MemoryObjectStore();
  const app = await createApp(config, {
    identityProvider: options.google,
    mailer: mail,
    pushSender: push,
    objectStore: store,
  });

  return {
    app,
    database,
    config,
    mail,
    push,
    store,
    mailSettled: () => app.get(MailService).settled(),
    close: async () => {
      await app.close();
      await redis?.stop();
      await s3?.container.stop();
      await database.stop();
    },
  };
}

let nextAddress = 1;
/** A fresh client address per call, so the sign-in rate limit only bites where a test means it to. */
export const freshAddress = () => `10.1.${Math.floor(nextAddress / 250)}.${nextAddress++ % 250}`;

export const originOf = (subdomain: string) => `http://${hostOf(subdomain)}`;

export const staffEmailOf = (subdomain: string) => demoEmail("director", subdomain);

/** Signs in (as the agency's demo Director unless told otherwise) and returns the cookie header. */
export async function signIn(
  app: NestFastifyApplication,
  subdomain: string,
  password: string = DEMO_PASSWORD,
  email: string = staffEmailOf(subdomain),
): Promise<string> {
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in",
    headers: { host: hostOf(subdomain), origin: originOf(subdomain) },
    payload: { email, password },
    remoteAddress: freshAddress(),
  });
  if (res.statusCode !== 200) throw new Error(`sign-in failed: ${res.statusCode} ${res.body}`);
  const cookie = res.cookies.find((c) => c.name === "cps_session");
  return `cps_session=${cookie!.value}`;
}
