import { Injectable } from "@nestjs/common";
import {
  readRecord,
  searchClientsInput,
  signUpRequestOutput,
  signUpRequestsOutput,
} from "@cpsdesk/contracts";
import { StaffAccessService } from "../../connected-apps/access/staff-access.service";
import { readTool } from "../../mcp/registry/read-tool";
import { SignUpQueueService } from "./sign-up-queue.service";

@Injectable()
export class SignUpReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly queue: SignUpQueueService,
  ) {}

  tools() {
    return [
      readTool(
        "list_sign_up_requests",
        "List people waiting to become clients, oldest first. Search by name, email or company.",
        searchClientsInput,
        signUpRequestsOutput,
        async (p, query) =>
          this.queue.page(p.agencyId, await this.access.person(p, "sign_ups:read"), query),
      ),
      readTool(
        "get_sign_up_request",
        "Read a waiting sign-up request by ID, and whether a client already has that company name.",
        readRecord,
        signUpRequestOutput,
        async (p, { id }) =>
          this.queue.detail(p.agencyId, await this.access.person(p, "sign_ups:read"), id),
      ),
    ];
  }
}
