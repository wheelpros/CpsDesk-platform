import { dashboardReads } from "./dashboard";

/** The tools behind `MCP_PAGE_TOOLS`, by page. Some join an area that already existed. */
export const pageReadAreas = { ...dashboardReads } as const;
export const pageChangeAreas = {} as const;

/** Whether a tool waits for `MCP_PAGE_TOOLS`, whatever area it is in. */
export const isPageTool = (name: string) =>
  Object.hasOwn(pageReadAreas, name) || Object.hasOwn(pageChangeAreas, name);
