import { Injectable } from "@nestjs/common";
import type { ShellCountSource, ShellViewer } from "../shell/shell-counts";
import { ContractsRepository } from "./build/contracts.repository";
import { MyContractsRepository } from "./client/my-contracts.repository";
import { ContractsViewerService, staffViewerOf } from "./contracts-viewer";

/** The badge on Documents: contracts waiting for this person's signature. */
@Injectable()
export class ContractsToSignSource implements ShellCountSource {
  readonly key = "contracts";

  constructor(
    private readonly viewers: ContractsViewerService,
    private readonly contracts: ContractsRepository,
    private readonly mine: MyContractsRepository,
  ) {}

  async count({ agencyId, user, holds }: ShellViewer): Promise<number | undefined> {
    if (user.kind === "client") {
      return this.mine.countToSign(agencyId, this.viewers.client(user));
    }
    const viewer = staffViewerOf(user, holds);
    return viewer && this.contracts.countToSign(agencyId, viewer);
  }
}
