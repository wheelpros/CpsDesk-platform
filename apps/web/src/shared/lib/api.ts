import {
  agencySchema,
  apiErrorSchema,
  clientAccountSchema,
  listOf,
  type Agency,
  type ClientAccount,
  type CreateClientAccount,
} from "@cpsdesk/contracts";
import type { z } from "zod";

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
async function request<T extends z.ZodType>(
  schema: T,
  path: string,
  init?: RequestInit,
): Promise<z.infer<T>> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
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

export const api = {
  agency: (): Promise<Agency> => request(agencySchema, "/agency"),
  clients: async (): Promise<ClientAccount[]> =>
    (await request(listOf(clientAccountSchema), "/clients")).items,
  createClient: (input: CreateClientAccount): Promise<ClientAccount> =>
    request(clientAccountSchema, "/clients", { method: "POST", body: JSON.stringify(input) }),
};
