import type { PhaseFileKind, StaffPhase } from "@cpsdesk/contracts";

/** A phase's files as saved, by the list they are in. */
export const savedPhaseFiles = (
  phase?: StaffPhase,
): Record<PhaseFileKind, StaffPhase["gallery"]> => ({
  client: phase?.clientFiles ?? [],
  client_images: phase?.clientImages ?? [],
  team: phase?.teamFiles ?? [],
  gallery: phase?.gallery ?? [],
});
