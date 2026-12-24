import type { Change } from "../changes/change";

/** The changes behind MCP_PAGE_TOOLS, page by page. */
export class PageChanges {
  constructor(private readonly pages: readonly { tools(): Change[] }[]) {}

  tools() {
    return this.pages.flatMap((page) => page.tools());
  }
}
