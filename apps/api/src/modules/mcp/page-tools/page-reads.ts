import type { StaffTool } from "../registry/staff-tool";

/** The reading tools behind MCP_PAGE_TOOLS, page by page. */
export class PageReads {
  constructor(private readonly pages: readonly { tools(): StaffTool[] }[]) {}

  tools() {
    return this.pages.flatMap((page) => page.tools());
  }
}
