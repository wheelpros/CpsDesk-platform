import { useMutation, useQueryClient } from "@tanstack/react-query";
import { WORK_NOTE_MAX_LENGTH } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { projectsApi } from "@/features/projects/projects-api";
import { PROJECTS } from "@/features/projects/projects-queries";

interface OwnNoteProps {
  projectId: string;
  phaseId: string;
  note: string | null;
  name: string;
}

/** The signed-in person's note on what they do. Saves on its own when they leave the box. */
export function OwnNote({ projectId, phaseId, note, name }: OwnNoteProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(note ?? "");
  const save = useMutation({
    mutationFn: (workNote: string) => projectsApi.setMyNote(projectId, phaseId, workNote),
    onSuccess: async () => {
      toast.success(t("projects.phaseForm.noteSaved"));
      await queryClient.invalidateQueries({ queryKey: PROJECTS });
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  return (
    <Textarea
      dir="auto"
      rows={2}
      className="min-h-16"
      maxLength={WORK_NOTE_MAX_LENGTH}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (draft.trim() !== (note ?? "")) save.mutate(draft);
      }}
      disabled={save.isPending}
      aria-label={t("projects.phaseForm.workNoteFor", { name })}
      placeholder={t("projects.phaseForm.workNotePlaceholder")}
    />
  );
}
