import { Injectable } from "@nestjs/common";
import {
  fileFoldersInput,
  fileFoldersOutput,
  filesInput,
  filesOutput,
  listedFileSchema,
} from "@cpsdesk/contracts";
import { isUuid } from "../../core/http/not-found";
import { pageFrom, pageOfItems } from "../../core/http/paging";
import { StaffAccessService } from "../connected-apps/access/staff-access.service";
import { readTool } from "../mcp/registry/read-tool";
import { LibraryFilesService } from "./files/library-files.service";
import { LibraryFoldersService } from "./folders/library-folders.service";

@Injectable()
export class LibraryReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly files: LibraryFilesService,
    private readonly folders: LibraryFoldersService,
  ) {}

  tools() {
    return [
      readTool(
        "list_files",
        "List your files and those colleagues shared with you, newest first: name, type, size, folder and who sees them. Contents and download links are never included.",
        filesInput,
        filesOutput,
        async (p, { page, search, kind, status, folderId, clientId }) => {
          if ([folderId, clientId].some((id) => id !== undefined && !isUuid(id)))
            return pageFrom([], 0, page);
          const user = await this.access.person(p, "files:read");
          const query = { page, kind, status, q: search, folder: folderId, client: clientId };
          const found = await this.files.page(p.agencyId, user, { ...query, sort: "newest" });
          const items = found.items.map((file) => listedFileSchema.parse(file));
          return pageFrom(items, found.total, page);
        },
      ),
      readTool(
        "list_file_folders",
        "List your own folders in Files, with how many files each has.",
        fileFoldersInput,
        fileFoldersOutput,
        async (p, { page }) => {
          const user = await this.access.person(p, "files:read");
          return pageOfItems((await this.folders.list(p.agencyId, user)).items, page);
        },
      ),
    ];
  }
}
