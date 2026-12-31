import type { ActivityReport } from "@cpsdesk/contracts";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { SaveState } from "@/shared/hooks/use-save-as-typed";
import { changesTo, reportQuery } from "../../../reports-queries";

interface Save {
  /** The part being saved, such as an activity's id. A later save of it replaces a failed one. */
  part: string;
  run: () => Promise<ActivityReport>;
  onSaved?: (report: ActivityReport) => void;
}

/**
 * Saves the report's parts as its author leaves them, one after another, so
 * the last answer always holds everything. Failed saves are kept to try again.
 */
export function useReportSaves(reportId: string) {
  const queryClient = useQueryClient();
  const [failed, setFailed] = useState<readonly Save[]>([]);
  /** The same, for what runs before the next render: sending right after a save. */
  const failedParts = useRef(new Set<string>());
  const [hasSaved, setHasSaved] = useState(false);
  /** Parts typed in but not left yet, read at the moment of leaving the page. */
  const typing = useRef(new Set<string>());
  const mutationKey = ["report-saves", reportId];
  const isSaving = useIsMutating({ mutationKey }) > 0;

  const { mutate, isPaused } = useMutation({
    mutationKey,
    ...changesTo(reportId),
    mutationFn: (save: Save) => save.run(),
    onSuccess: (report, { part, onSaved }) => {
      queryClient.setQueryData(reportQuery(reportId).queryKey, report);
      failedParts.current.delete(part);
      setFailed((saves) => saves.filter((other) => other.part !== part));
      setHasSaved(true);
      onSaved?.(report);
    },
    onError: (_, save) => {
      failedParts.current.add(save.part);
      setFailed((saves) => [...saves.filter((other) => other.part !== save.part), save]);
    },
  });

  const state: SaveState = isSaving
    ? "saving"
    : failed.length
      ? "failed"
      : hasSaved
        ? "saved"
        : "idle";
  return {
    state,
    save: (save: Save) => mutate(save),
    retry: () => failed.forEach((save) => mutate(save)),
    hasFailed: () => failedParts.current.size > 0,
    startTyping: (part: string) => void typing.current.add(part),
    stopTyping: (part: string) => void typing.current.delete(part),
    hasUnsaved: () => failed.length > 0 || isPaused || typing.current.size > 0,
  };
}

export type ReportSaves = ReturnType<typeof useReportSaves>;
