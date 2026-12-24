import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../mcp/changes/change";
import { LibraryAudienceService } from "./audience/library-audience.service";
import { LibraryFilesService } from "./files/library-files.service";
import { LibraryFoldersService } from "./folders/library-folders.service";

@Injectable()
export class LibraryChanges {
  constructor(
    private readonly folders: LibraryFoldersService,
    private readonly files: LibraryFilesService,
    private readonly audience: LibraryAudienceService,
  ) {}

  tools() {
    return [
      this.createFolder(),
      this.renameFolder(),
      this.updateFile(),
      this.share(),
      this.stopSharing(),
      this.setTeamAccess(),
    ];
  }

  private createFolder() {
    return change(
      "create_file_folder",
      "Create a folder in your Files.",
      async ({ agency, user, actor }, { name }) => {
        await this.folders.list(agency.id, user);
        return {
          state: null,
          apply: async () => (await this.folders.create(agency.id, user, name, actor)).id,
        };
      },
    );
  }

  private renameFolder() {
    return change(
      "rename_file_folder",
      "Rename one of your folders in Files.",
      async ({ agency, user, actor }, { id, name }) => {
        const { items } = await this.folders.list(agency.id, user);
        const folder = items.find((item) => item.id === id);
        requireChange(folder && folder.name !== name);
        return {
          state: folder.name,
          names: { [id]: folder.name },
          apply: async () => {
            await this.folders.rename(agency.id, user, id, name, actor);
            return id;
          },
        };
      },
    );
  }

  private updateFile() {
    return change(
      "update_file",
      "Rename one of your files or move it to one of your folders. A null folderId takes it out of its folder. The extension stays.",
      async ({ agency, user, actor }, { id, ...input }) => {
        requireChange(input.name !== undefined || input.folderId !== undefined);
        const { record, folder } = await this.files.prepareUpdate(agency.id, user, id, input);
        const current = { name: record.file.name, folder: record.folder?.name ?? null };
        return {
          state: [current, record.folder?.id, folder],
          names: { [id]: record.file.name, ...(folder && { [folder.id]: folder.name }) },
          about: { currentName: current.name, currentFolder: current.folder },
          apply: async () => (await this.files.update(agency.id, user, id, input, actor)).id,
        };
      },
    );
  }

  private share() {
    return change(
      "share_files",
      "Share your files with clients. Everyone at each client can open them and gets one email.",
      async ({ agency, user, actor }, input) => {
        const { files, clients } = await this.audience.prepareShare(agency.id, user, input);
        return {
          state: [files, clients],
          names: Object.fromEntries([...files, ...clients].map(({ id, name }) => [id, name])),
          about: {
            files: files.map(({ name }) => name),
            clients: clients.map(({ name }) => name),
          },
          apply: async () => {
            await this.audience.share(agency, user, input, actor);
            return undefined;
          },
        };
      },
    );
  }

  private stopSharing() {
    return change(
      "stop_sharing_file",
      "Stop sharing a file with a client. They can't open it any more.",
      async ({ agency, user, actor }, { id, clientId }) => {
        const share = { fileId: id, clientAccountId: clientId };
        const file = await this.audience.prepareStop(agency.id, user, share);
        return {
          state: file.name,
          names: { [id]: file.name },
          apply: async () => {
            await this.audience.stop(agency, user, share, actor);
            return id;
          },
        };
      },
    );
  }

  private setTeamAccess() {
    return change(
      "set_file_team_access",
      'Set which colleagues see one of your files: "none", "everyone" with Files, or the "people" in userIds. It replaces who sees it now. Clients stay as they are.',
      async ({ agency, user, actor }, { id, access, userIds }) => {
        const team = { access, userIds };
        requireChange((access === "people") === userIds.length > 0);
        const { file, people, clients, chosen } = await this.audience.prepareTeam(
          agency.id,
          user,
          id,
          team,
        );
        const input = { team, clientIds: clients.map((client) => client.id) };
        return {
          state: [file.teamAccess, people, clients],
          names: {
            [id]: file.name,
            ...Object.fromEntries(chosen.map((person) => [person.id, person.name])),
          },
          about: { currentAccess: file.teamAccess, currentPeople: people.map(({ name }) => name) },
          apply: async () => (await this.audience.set(agency, user, id, input, actor)).id,
        };
      },
    );
  }
}
