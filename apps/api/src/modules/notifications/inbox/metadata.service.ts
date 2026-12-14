import { pageFrom } from "../../../core/http/paging";
import type { MetadataRepository } from "./metadata.repository";
export class MetadataService {
  constructor(private readonly repo: MetadataRepository) {}
  async page(agencyId: string, id: string, page: number) {
    const { items, total } = await this.repo.page(agencyId, id, page);
    return pageFrom(
      items.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
      total,
      page,
    );
  }
  unread(agencyId: string, id: string) {
    return this.repo.unread(agencyId, id);
  }
}
