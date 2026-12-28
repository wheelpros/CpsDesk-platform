import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  PHASE_FILE_KINDS,
  PHASE_LINK_MAX_LENGTH,
  type PhaseFileKind,
  type PhaseInput,
  type PhaseTeammate,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { FileList } from "@/features/work-form/own-part/send-files";
import { useOwnPart } from "@/features/work-form/own-part/use-own-part";
import { projectsApi } from "../../projects-api";
import { PROJECTS } from "../../projects-queries";
import { savedPhaseFiles } from "../model/phase-files";
import { phaseInputsNow } from "../model/phase-input-state";
import { COVER_ID, coverOf } from "./cover-files";

/** A teammate's part of a phase, on the form phases share with posts. */
export function useOwnPhase(phase: StaffPhase, part: PhaseTeammate) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id: phaseId, projectId } = phase;
  return useOwnPart<PhaseInput, PhaseFileKind | "cover">({
    part,
    lock: phase.inputLock,
    texts: { text: phase.description, link: phase.link },
    textInput: "description",
    limits: { textMax: PHASE_DESCRIPTION_TEXT_MAX_LENGTH, linkMax: PHASE_LINK_MAX_LENGTH },
    files: {
      cover: {
        saved: [{ id: COVER_ID, name: t("workInputs.phase.cover") }],
        add: (file) => projectsApi.setCover(projectId, phaseId, file),
        remove: () => projectsApi.removeCover(projectId, phaseId),
      },
      ...fileLists(phase),
    },
    stateOf: ({ text, link }, { cover, ...files }) =>
      phaseInputsNow({ description: text, link, cover: coverOf(cover), files }, phase),
    save: ({ text, ...rest }) =>
      projectsApi.saveMyPart(projectId, phaseId, { ...rest, description: text }),
    queryKey: PROJECTS,
    open: () =>
      navigate({ to: "/projects/$id/phases/$phaseId", params: { id: projectId, phaseId } }),
  });
}

function fileLists(phase: StaffPhase) {
  const saved = savedPhaseFiles(phase);
  const listOf = (kind: PhaseFileKind): FileList => ({
    saved: saved[kind],
    add: (file) => projectsApi.addFile(phase.projectId, phase.id, kind, file),
    remove: (fileId) => projectsApi.removeFile(phase.projectId, phase.id, fileId),
  });
  return Object.fromEntries(PHASE_FILE_KINDS.map((kind) => [kind, listOf(kind)])) as Record<
    PhaseFileKind,
    FileList
  >;
}
