import {
  agencySchema,
  apiErrorSchema,
  currentUserSchema,
  invitationSchema,
  type Agency,
  type CurrentUser,
  type AcceptInvitation,
  type CompletePasswordReset,
  type Invitation,
  type RequestPasswordReset,
  type SignIn,
  type SignUp,
  shellCountsSchema,
  type ShellCounts,
} from "@cpsdesk/contracts";
import { z } from "zod";

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Same-origin calls: the host names the agency, so no tenant id is ever sent. */
export async function request<T extends z.ZodType>(
  schema: T,
  path: string,
  init?: RequestInit,
): Promise<z.infer<T>> {
  const response = await fetch(`/api${path}`, {
    ...init,
    // A string body is JSON; FormData sets its own multipart boundary.
    headers: typeof init?.body === "string" ? { "content-type": "application/json" } : undefined,
    credentials: "same-origin",
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(body);
    const error = parsed.success
      ? parsed.data.error
      : { code: "network_error", message: response.statusText };
    throw new ApiRequestError(response.status, error.code, error.message);
  }
  return schema.parse(body);
}

const json = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

/** A write with a JSON body (or none). */
export const send = (method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const isUnauthorized = (error: unknown) =>
  error instanceof ApiRequestError && error.status === 401;

export const api = {
  me: (): Promise<CurrentUser> => request(currentUserSchema, "/auth/me"),
  signIn: (input: SignIn): Promise<CurrentUser> =>
    request(currentUserSchema, "/auth/sign-in", json(input)),
  signOut: (): Promise<null> => request(z.null(), "/auth/sign-out", { method: "POST" }),
  requestPasswordReset: (input: RequestPasswordReset): Promise<null> =>
    request(z.null(), "/auth/password-reset", json(input)),
  checkPasswordReset: (token: string): Promise<null> =>
    request(z.null(), "/auth/password-reset/check", json({ token })),
  completePasswordReset: (input: CompletePasswordReset): Promise<null> =>
    request(z.null(), "/auth/password-reset/complete", json(input)),
  checkInvitation: (token: string): Promise<Invitation> =>
    request(invitationSchema, "/invitations/check", json({ token })),
  acceptInvitation: (input: AcceptInvitation): Promise<CurrentUser> =>
    request(currentUserSchema, "/invitations/accept", json(input)),
  signUp: (input: SignUp): Promise<null> => request(z.null(), "/sign-up", json(input)),
  agency: (): Promise<Agency> => request(agencySchema, "/agency"),
  shellCounts: (): Promise<ShellCounts> => request(shellCountsSchema, "/shell/counts"),
};
