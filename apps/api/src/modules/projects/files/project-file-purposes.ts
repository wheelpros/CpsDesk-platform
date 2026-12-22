import type { PhaseFileKind } from "@cpsdesk/contracts";
import type { FilePurpose } from "@cpsdesk/db";

/** The lists a phase keeps, as the API names them. */
export const PHASE_FILE_KINDS = {
  team: "phase_team",
  client: "phase_client",
  gallery: "phase_gallery",
  client_images: "phase_client_image",
} as const satisfies Record<PhaseFileKind, FilePurpose>;

/** What the client sees of a phase, and so what they approve. */
export const CLIENT_FILE_PURPOSES: FilePurpose[] = [
  "phase_cover",
  "phase_client",
  "phase_client_image",
];

const IMAGE_PURPOSES: readonly FilePurpose[] = [
  "phase_gallery",
  "phase_client_image",
  "phase_cover",
  "project_image",
];

export const isImagePurpose = (purpose: FilePurpose) => IMAGE_PURPOSES.includes(purpose);
