import { z } from "zod";
import { type App, type Credentials, tokens } from "../connections/connection.repository.js";
import { documentFor, scopes } from "../oauth/profiles.js";
import { readJson, type Remote } from "./transport.js";
import { digest } from "../connections/vault.js";

const reply = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  scope: z.string().optional(),
  expires_in: z.number().int().positive(),
  token_type: z.literal("Bearer"),
});
const discovery = z.object({
  issuer: z.string(),
  authorization_endpoint: z.string(),
  token_endpoint: z.string(),
  client_id_metadata_document_supported: z.literal(true),
  scopes_supported: z.array(z.string()),
});

export class Portal {
  constructor(private remote: Remote) {}
  async authorize(host: string, app: App, requested: string[], signal: AbortSignal) {
    const issuer = "https://" + host;
    const response = await this.remote(
      new URL(issuer + "/.well-known/oauth-authorization-server"),
      signal,
    );
    const meta = discovery.parse(await readJson(response));
    if (
      response.status !== 200 ||
      meta.issuer !== issuer ||
      meta.authorization_endpoint !== issuer + "/api/oauth/authorize" ||
      meta.token_endpoint !== issuer + "/api/oauth/token"
    )
      throw Error("Untrusted issuer");
    const scope = scopes
      .filter((s) => requested.includes(s) && meta.scopes_supported.includes(s))
      .join(" ");
    if (!scope.split(" ").includes("whoami")) throw Error("Identity unavailable");
    const profile = documentFor(app);
    return {
      scope,
      url: (state: string, verifier: string) => {
        const query = new URLSearchParams({
          state,
          scope,
          resource: issuer + "/api/mcp",
          response_type: "code",
          client_id: profile.client_id,
          redirect_uri: profile.redirect_uris[0]!,
          code_challenge_method: "S256",
          code_challenge: digest(verifier),
        });
        return meta.authorization_endpoint + "?" + query;
      },
    };
  }
  private post(
    host: string,
    app: App,
    path: string,
    fields: Record<string, string>,
    signal: AbortSignal,
  ) {
    const issuer = "https://" + host;
    return this.remote(new URL(issuer + "/api/oauth/" + path), signal, {
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
      body: Buffer.from(
        new URLSearchParams({ client_id: documentFor(app).client_id, ...fields }).toString(),
      ),
    });
  }
  private async exchange(
    host: string,
    app: App,
    scope: string,
    fields: Record<string, string>,
    signal: AbortSignal,
  ) {
    const response = await this.post(
      host,
      app,
      "token",
      { ...fields, resource: "https://" + host + "/api/mcp" },
      signal,
    );
    const result = await readJson(response);
    if (
      response.status === 400 &&
      z.object({ error: z.literal("invalid_grant") }).safeParse(result).success
    )
      return;
    if (response.status !== 200) throw Error("Portal unavailable");
    const pair = reply.parse(result);
    const granted = (pair.scope ?? scope).split(" ");
    if (!granted.includes("whoami") || !granted.every((s) => scope.split(" ").includes(s)))
      throw Error("Unexpected grant");
    return tokens.parse({
      access: pair.access_token,
      refresh: pair.refresh_token,
      scope: granted.join(" "),
      expires: Date.now() + 1000 * pair.expires_in,
    });
  }
  redeem(
    host: string,
    app: App,
    scope: string,
    code: string,
    verifier: string,
    signal: AbortSignal,
  ) {
    return this.exchange(
      host,
      app,
      scope,
      {
        grant_type: "authorization_code",
        code,
        code_verifier: verifier,
        redirect_uri: documentFor(app).redirect_uris[0]!,
      },
      signal,
    );
  }
  renew(host: string, app: App, prior: Credentials) {
    return this.exchange(
      host,
      app,
      prior.scope,
      { grant_type: "refresh_token", refresh_token: prior.refresh },
      AbortSignal.timeout(5500),
    );
  }
  async disconnect(host: string, app: App, token: string) {
    const response = await this.post(
      host,
      app,
      "revoke",
      { token, token_type_hint: "refresh_token" },
      AbortSignal.timeout(3000),
    );
    response.body.destroy();
    return response.status === 200;
  }
}
