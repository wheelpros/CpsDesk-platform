import { webUrlOf, type AppConfig } from "../../config";

const TIMEOUT_MS = 10_000;

export type AddressCheck = "ok" | "unreachable" | "wrong_agency";

/** Asks the agency's public address who it is: DNS, certificate, routing and lookup in one request. */
export async function checkAddress(
  config: AppConfig,
  agency: { id: string; subdomain: string },
  request: typeof fetch = fetch,
): Promise<AddressCheck> {
  try {
    const response = await request(webUrlOf(config, agency.subdomain, "/api/agency"), {
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return "unreachable";
    const { id } = (await response.json()) as { id?: unknown };
    return id === agency.id ? "ok" : "wrong_agency";
  } catch {
    return "unreachable";
  }
}
