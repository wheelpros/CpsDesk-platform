import type { PhaseFileKind, StaffPhase } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import type { FileChanges } from "@/shared/ui/files/files-field";
import type { ImageChange } from "@/shared/ui/image-picker";
import { toast } from "@/shared/ui/sonner";
import { PROJECTS } from "../projects-queries";
import type { PhaseFormValues } from "./model/phase-form-schema";
import { savePhase } from "./model/save-phase";
import type { SaveIntent } from "./model/phase-schedule";

interface SavePhaseOptions {
  projectId: string;
  phase?: StaffPhase;
  cover: ImageChange;
  files: Record<PhaseFileKind, FileChanges>;
  /** Called once saved, before the phase's page opens. */
  onSaved: () => void;
}

/** Saves the phase, says how it went, then opens it. */
export function useSavePhase({ projectId, phase, cover, files, onSaved }: SavePhaseOptions) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  return useMutation({
    mutationFn: ({ values, intent }: { values: PhaseFormValues; intent: SaveIntent }) =>
      savePhase({ projectId, phase, idempotencyKey, values, intent, cover, files }),
    onSuccess: async ({ id, failedFiles, askedApproval }, { values }) => {
      if (askedApproval === false) toast.error(t("approvals.askFailed"));
      if (failedFiles.length) {
        toast.error(
          t("projects.phaseForm.filesFailed", {
            names: formatList(failedFiles.map(isolate), i18n.language),
          }),
        );
      } else if (askedApproval !== false) {
        const key = askedApproval ? "approvals.savedAndAsked" : "projects.phaseForm.saved";
        toast.success(t(key, { name: isolate(values.title) }));
      }
      onSaved();
      await queryClient.invalidateQueries({ queryKey: PROJECTS });
      await navigate({
        to: "/projects/$id/phases/$phaseId",
        params: { id: projectId, phaseId: id },
      });
    },
  });
}
