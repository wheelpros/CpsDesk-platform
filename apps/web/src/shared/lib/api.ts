import { apiErrorSchema } from "@cpsdesk/contracts";
import i18n from "i18next";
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
    headers: headersFor(init),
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

/**
 * The reading language goes with every call (a demo site answers in it). A
 * string body is JSON; FormData sets its own multipart boundary.
 */
function headersFor(init?: RequestInit): Record<string, string> {
  return {
    ...(i18n.language && { "accept-language": i18n.language }),
    ...(typeof init?.body === "string" && { "content-type": "application/json" }),
  };
}

/** A write with a JSON body (or none). */
export const send = (method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const isUnauthorized = (error: unknown) =>
  error instanceof ApiRequestError && error.status === 401;
