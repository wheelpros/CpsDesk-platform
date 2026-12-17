import { Injectable } from "@nestjs/common";
import { pageFrom } from "../../../core/http/paging";
import { MetadataRepository } from "./metadata.repository";

@Injectable()
export class MetadataService {
  constructor(private readonly repo: MetadataRepository) {}

  async page(agencyId: string, id: string, page: number, announcements: boolean) {
    const { items, total } = await this.repo.page(agencyId, id, page, announcements);
    return pageFrom(
      items.map(({ targetId, ...row }) => ({
        ...row,
        ...(row.category === "announcements" && targetId && { announcementId: targetId }),
        createdAt: row.createdAt.toISOString(),
      })),
      total,
      page,
    );
  }

  unread(agencyId: string, id: string, announcements: boolean) {
    return this.repo.unread(agencyId, id, announcements);
  }
}
