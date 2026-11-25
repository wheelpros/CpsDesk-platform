import type { LibraryFile, TeamAudience } from "@cpsdesk/contracts";

/** Who should see a file, as the form holds it: people stay remembered while another choice is tried. */
export interface AudienceDraft {
  access: TeamAudience["access"];
  userIds: string[];
  clientIds: string[];
}

export const emptyAudience = (): AudienceDraft => ({ access: "none", userIds: [], clientIds: [] });

export const audienceOf = (file: LibraryFile): AudienceDraft => ({
  access: file.team?.access ?? "none",
  userIds: file.team?.people.map((person) => person.id) ?? [],
  clientIds: file.clients.map((client) => client.id),
});

/** "Chosen people" needs at least one. */
export const isComplete = (draft: AudienceDraft) =>
  draft.access !== "people" || draft.userIds.length > 0;

export const toTeam = ({ access, userIds }: AudienceDraft): TeamAudience => ({
  access,
  userIds: access === "people" ? userIds : [],
});
