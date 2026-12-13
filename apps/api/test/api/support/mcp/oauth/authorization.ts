import { createHash } from "node:crypto";
import { newToken } from "../../../../../src/core/auth/tokens";
import { clientId, issuer, redirect, resource } from "./issuer";
import type { localFetch } from "../https";

export function authorizationRequest(client: "Claude" | "ChatGPT") {
  const client_id = client === "Claude" ? "cpsdesk-claude" : clientId;
  const redirect_uri = client === "Claude" ? "https://claude.ai/api/mcp/auth_callback" : redirect;
  const verifier = newToken();
  const state = newToken();
  const params = new URLSearchParams({
    client_id,
    resource,
    scope: "whoami",
    response_type: "code",
    redirect_uri,
    state,
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  });

  return {
    client_id,
    redirect_uri,
    verifier,
    state,
    url: new URL("/api/oauth/authorize?" + params, issuer),
  };
}
// Simulate redirects only between the disposable issuer and its interaction page.
export async function authorize(
  send: ReturnType<typeof localFetch>,
  cookie: string,
  decision = "allow",
  beforeDecision?: () => Promise<void>,
) {
  const { verifier, state, url } = authorizationRequest("ChatGPT");
  const jar = new Map<string, string>();
  let next = url;
  for (let hop = 0; hop < 8 && next.origin === issuer; hop++) {
    const interaction = next.pathname.startsWith("/api/oauth/connect/");
    const headers = { cookie: [cookie, ...jar.values()].join("; "), origin: issuer };
    let ticket = "";
    if (interaction) {
      const page = await send(next, { headers });
      const html = await page.text();
      if (page.status !== 200) throw new Error("No redirect at interaction (" + page.status + ")");
      ticket = html.match(/name="ticket" value="([^"]+)"/)?.[1] ?? "";
      if (!ticket) throw new Error("No redirect at interaction (401)");
      await beforeDecision?.();
    }
    const result = await send(
      next,
      interaction
        ? {
            method: "POST",
            headers: { ...headers, "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ decision, ticket }),
          }
        : { headers },
    );
    for (const entry of result.headers.getSetCookie()) {
      jar.set(entry.split("=")[0]!, entry.split(";")[0]!);
    }
    const location = result.headers.get("location");
    if (!location)
      throw new Error("No redirect at " + next.pathname.split("/")[1] + " (" + result.status + ")");
    next = new URL(location, issuer);
  }
  if (
    next.origin + next.pathname !== redirect ||
    next.searchParams.get("state") !== state ||
    next.searchParams.get("iss") !== issuer
  )
    throw new Error("Invalid authorization response");
  return {
    code: next.searchParams.get("code") ?? "",
    error: next.searchParams.get("error"),
    code_verifier: verifier,
  };
}

export async function approvedCode(send: ReturnType<typeof localFetch>, cookie: string) {
  const { code, code_verifier, error } = await authorize(send, cookie);
  if (!code || error) throw new Error(error ?? "Missing code");
  return { code, code_verifier, redirect_uri: redirect, grant_type: "authorization_code" };
}
