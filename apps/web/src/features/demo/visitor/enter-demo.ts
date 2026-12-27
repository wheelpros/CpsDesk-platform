import type { QueryClient } from "@tanstack/react-query";
import { replaceSession } from "@/features/auth/session-cache";
import { demoApi } from "../demo-api";

/**
 * Spends the pass the personal link gave, which works once and for a minute.
 * It arrives after the #, so no server on the way has seen it.
 */
export async function enterDemo(queryClient: QueryClient, pass: string): Promise<boolean> {
  if (!pass) return false;
  const user = await demoApi.enter(pass).catch(() => null);
  if (user) replaceSession(queryClient, user);
  return user !== null;
}
