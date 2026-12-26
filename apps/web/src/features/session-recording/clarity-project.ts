import { queryOptions } from "@tanstack/react-query";

export interface ClarityProject {
  id: string;
  /** Recordings show the page's text. Only for a site with sample data. */
  showsText: boolean;
}

/** Clarity's own form of ID, lower-case letters and digits, then " show-text" where it applies. */
export function parseClarityProject(answer: string): ClarityProject | null {
  const [, id, showText] = /^([a-z0-9]{1,32})( show-text)?$/.exec(answer) ?? [];
  return id ? { id, showsText: showText !== undefined } : null;
}

/**
 * This site's Microsoft Clarity project, from the settings of the web
 * container (see the Caddyfile). Null on a site without one, and on the dev
 * server, which answers with the app's page.
 */
async function fetchClarityProject(): Promise<ClarityProject | null> {
  const response = await fetch("/clarity-project");
  return response.ok ? parseClarityProject(await response.text()) : null;
}

export const clarityProjectQuery = queryOptions({
  queryKey: ["clarity-project"],
  queryFn: fetchClarityProject,
  staleTime: Infinity,
});
