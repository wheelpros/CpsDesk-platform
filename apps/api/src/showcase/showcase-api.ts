import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { multipartFile, type UploadFile } from "./multipart";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** The file's form field ("file" unless told otherwise) and any text fields sent before it. */
export interface UploadForm {
  field?: string;
  fields?: Record<string, string>;
}

/** A step that the API refused: the showcase stops rather than leave half a demo. */
export class ShowcaseRequestError extends Error {
  constructor(method: string, url: string, status: number, body: string) {
    super(`${method} ${url} answered ${status}: ${body.slice(0, 500)}`);
  }
}

/**
 * Drives the API the way the portal's pages do, on the demo agency's host, so
 * everything the showcase writes passes the same rules, audit trail and
 * notifications as a person's work.
 */
export class ShowcaseApi {
  private addresses = 0;

  constructor(
    private readonly app: NestFastifyApplication,
    readonly host: string,
  ) {}

  async signIn(email: string, password: string): Promise<Visitor> {
    const res = await this.send("POST", "/api/auth/sign-in", "", { email, password });
    const cookie = res.cookies.find((c) => c.name.endsWith("session"));
    if (!cookie) throw new Error(`No session for ${email}`);
    return new Visitor(this, `${cookie.name}=${cookie.value}`);
  }

  /** A visitor with no account, such as someone answering a public inquiry. */
  anonymous(): Visitor {
    return new Visitor(this, "");
  }

  async send(method: Method, url: string, cookie: string, payload?: object, headers = {}) {
    const res = await this.app.inject({
      method,
      url,
      payload: payload as Record<string, unknown> | undefined,
      // Each call its own address, so per-address limits meant for people don't trip the seed.
      remoteAddress: `10.9.${Math.floor(this.addresses / 250)}.${this.addresses++ % 250}`,
      headers: { host: this.host, origin: `https://${this.host}`, cookie, ...headers },
    });
    if (res.statusCode >= 400)
      throw new ShowcaseRequestError(method, url, res.statusCode, res.body);
    return res;
  }

  async upload(cookie: string, method: Method, url: string, file: UploadFile, form: UploadForm) {
    const { payload, contentType } = multipartFile(form.field ?? "file", file, form.fields);
    return this.send(method, url, cookie, payload as unknown as object, {
      "content-type": contentType,
    });
  }
}

/** One signed-in person, or an anonymous visitor. */
export class Visitor {
  constructor(
    private readonly api: ShowcaseApi,
    private readonly cookie: string,
  ) {}

  async get<T>(url: string): Promise<T> {
    return (await this.api.send("GET", url, this.cookie)).json();
  }

  async write<T>(method: Exclude<Method, "GET">, url: string, payload?: object): Promise<T> {
    const res = await this.api.send(method, url, this.cookie, payload);
    return (res.body ? res.json() : undefined) as T;
  }

  async upload<T>(
    method: Method,
    url: string,
    file: UploadFile,
    form: UploadForm = {},
  ): Promise<T> {
    return (await this.api.upload(this.cookie, method, url, file, form)).json();
  }
}
