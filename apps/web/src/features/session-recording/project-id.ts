import { queryOptions } from "@tanstack/react-query";

/** Clarity's own form: lower-case letters and digits. Anything else means the site has no project. */
export const parseProjectId = (text: string): string | null =>
  /^[a-z0-9]{1,32}$/.test(text) ? text : null;

/**
 * This site's Microsoft Clarity project, from CLARITY_PROJECT_ID of the web
 * container (see the Caddyfile). Null on a site without one, and on the dev
 * server, which answers with the app's page.
 */
async function fetchProjectId(): Promise<string | null> {
  const response = await fetch("/clarity-project-id");
  return response.ok ? parseProjectId(await response.text()) : null;
}

export const projectIdQuery = queryOptions({
  queryKey: ["clarity-project-id"],
  queryFn: fetchProjectId,
  staleTime: Infinity,
});
