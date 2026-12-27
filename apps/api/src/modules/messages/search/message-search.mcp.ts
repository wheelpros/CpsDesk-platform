import { Injectable } from "@nestjs/common";
import { messageSearchInput, messageSearchOutput } from "@cpsdesk/contracts";
import { pageOfItems } from "../../../core/http/paging";
import { readTool } from "../../mcp/registry/read-tool";
import { viewerOf } from "../messages.mcp";
import { MessageSearchService } from "./message-search.service";

@Injectable()
export class MessageSearchReads {
  constructor(private readonly messages: MessageSearchService) {}

  tools() {
    return [
      readTool(
        "search_messages",
        "Find words in your staff and client chats, newest first. Covers the latest 30 matches.",
        messageSearchInput,
        messageSearchOutput,
        async (p, { q, page }) =>
          pageOfItems(await this.messages.searchAs(p.agencyId, viewerOf(p), q), page),
      ),
    ];
  }
}
