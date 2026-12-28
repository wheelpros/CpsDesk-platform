import { zodResolver } from "@hookform/resolvers/zod";
import { PHASE_FILE_KINDS, type PhaseFileKind, type StaffPhase } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { fileJobs, type FileJob, type WorkApi } from "@/features/work-form/model/save-work";
import { ownChangeOf, type OwnMember } from "@/features/work-form/own-part/editor/own-member";
import { useWorkForm } from "@/features/work-form/use-work-form";
import { useAgencyToday } from "@/shared/agency/agency-context";
import type { FileChanges } from "@/shared/ui/files/files-field";
import type { ImageChange } from "@/shared/ui/image-picker";
import { projectsApi } from "../projects-api";
import { savedPhaseFiles } from "./model/phase-files";
import { PROJECTS } from "../projects-queries";
import {
  emptyPhase,
  phaseBodyOf,
  phaseFormFor,
  phaseValuesOf,
  scheduleOf,
  type PhaseFormValues,
} from "./model/phase-form-schema";
import { PHASE_STEP_FIELDS, PHASE_STEPS, type PhaseStep } from "./model/phase-steps";

interface PhaseFormOptions {
  projectId: string;
  phase?: StaffPhase;
  step: PhaseStep;
  onStep: (step: PhaseStep) => void;
}

/** The phase's values, cover and rules, on the form phases share with posts. */
export function usePhaseForm({ projectId, phase, step, onStep }: PhaseFormOptions) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const today = useAgencyToday();
  const [cover, setCover] = useState<ImageChange>(null);
  const own = { userId: useSignedInUser().id, saved: phase?.teammates };
  const schedule = phase && scheduleOf(phase);
  const form = useForm<PhaseFormValues>({
    resolver: zodResolver(phaseFormFor({ today, saved: schedule, own })),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: phase ? phaseValuesOf(phase, own) : emptyPhase(own),
  });
  const work = useWorkForm({
    form,
    steps: PHASE_STEPS,
    fieldsOf: PHASE_STEP_FIELDS,
    step,
    onStep,
    saved: phase &&
      schedule && {
        id: phase.id,
        version: phase.version,
        isPublished: phase.visibility !== "draft",
        schedule,
      },
    fileKinds: PHASE_FILE_KINDS,
    hasOtherChanges: cover !== null,
    requestOf: (values, files) => {
      const ownPart = ownChangeOf(values, own);
      return {
        api: phaseApi(projectId, values, own),
        files: [...coverJobs(projectId, cover, t), ...phaseFileJobs(projectId, files, phase)],
        ask: (id, body) => projectsApi.askApproval(projectId, id, body),
        own: ownPart && ((id) => projectsApi.saveMyPart(projectId, id, ownPart)),
      };
    },
    queryKey: PROJECTS,
    open: (phaseId) =>
      navigate({ to: "/projects/$id/phases/$phaseId", params: { id: projectId, phaseId } }),
  });
  return { form, own, cover, onCover: setCover, ...work };
}

const phaseApi = (projectId: string, values: PhaseFormValues, own: OwnMember): WorkApi => ({
  create: (schedule, idempotencyKey) =>
    projectsApi.createPhase(projectId, { ...phaseBodyOf(values, schedule, own), idempotencyKey }),
  update: (id, schedule, base) =>
    projectsApi.updatePhase(projectId, id, {
      ...phaseBodyOf(values, schedule, own),
      ...base,
    }),
});

function coverJobs(projectId: string, cover: ImageChange, t: TFunction): FileJob[] {
  if (!cover) return [];
  if ("file" in cover) {
    const { file } = cover;
    return [
      {
        name: file.name,
        clientSees: true,
        send: (id) => projectsApi.setCover(projectId, id, file),
      },
    ];
  }
  return [
    {
      name: t("projects.phaseForm.cover"),
      clientSees: true,
      send: (id) => projectsApi.removeCover(projectId, id),
    },
  ];
}

function phaseFileJobs(
  projectId: string,
  files: Record<PhaseFileKind, FileChanges>,
  phase?: StaffPhase,
): FileJob[] {
  const saved = savedPhaseFiles(phase);
  return PHASE_FILE_KINDS.flatMap((kind) =>
    fileJobs(files[kind], {
      clientSees: kind === "client" || kind === "client_images",
      saved: saved[kind],
      add: (id, file) => projectsApi.addFile(projectId, id, kind, file),
      remove: (id, fileId) => projectsApi.removeFile(projectId, id, fileId),
    }),
  );
}
