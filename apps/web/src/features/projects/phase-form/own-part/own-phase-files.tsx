import {
  PHASE_FILE_LIMIT,
  type PhaseFileKind,
  type PhaseInput,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { UploadField } from "@/features/work-form/fields/upload-field";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { savedPhaseFiles } from "../model/phase-files";

/** In the order the whole form shows them. */
const LISTS = {
  client_images: { accepts: "images", upload: "addClientImages" },
  client: { accepts: "documents", upload: "addClientFiles" },
  gallery: { accepts: "images", upload: "addGalleryImages" },
  team: { accepts: "documents", upload: "addTeamFiles" },
} as const;

interface OwnPhaseFilesProps {
  phase: StaffPhase;
  /** The inputs that are theirs to fill in now. */
  given: readonly PhaseInput[];
  files: Record<PhaseFileKind, FileChanges>;
  onFiles: (kind: PhaseFileKind) => (changes: FileChanges) => void;
  disabled: boolean;
}

/** The phase's pictures and files a teammate was given, one list under the other. */
export function OwnPhaseFiles({ phase, given, files, onFiles, disabled }: OwnPhaseFilesProps) {
  const { t } = useTranslation();
  const saved = savedPhaseFiles(phase);
  const kinds = (Object.keys(LISTS) as PhaseFileKind[]).filter((kind) => given.includes(kind));
  return kinds.map((kind) => (
    <UploadField
      key={kind}
      title={t(`workInputs.phase.${kind}`)}
      uploadLabel={t(`projects.files.${LISTS[kind].upload}`)}
      accepts={LISTS[kind].accepts}
      limit={PHASE_FILE_LIMIT}
      existing={saved[kind]}
      changes={files[kind]}
      onChange={onFiles(kind)}
      disabled={disabled}
    />
  ));
}
