import type { AskApproval } from "@cpsdesk/contracts";
import type { QueryKey } from "@tanstack/react-query";
import { useState } from "react";
import type { Path, UseFormReturn } from "react-hook-form";
import { askBodyOf, type AskOnSave } from "@/features/approvals/ask-on-save";
import { useAgencyClock } from "@/shared/agency/agency-context";
import { hasFileChanges, noChangesTo, type FileChanges } from "@/shared/ui/files/files-field";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
import { useUnsavedWork } from "@/shared/ui/use-unsaved-work";
import { type FileJob, type WorkApi } from "./model/save-work";
import {
  heldSchedule,
  scheduleBody,
  standingOf,
  type SaveIntent,
  type Schedule,
} from "./model/schedule";
import { useSaveWork } from "./use-save-work";

/** What the shared part of the form reads from a post's or a phase's own values. */
export interface WorkValues extends Schedule {
  title: string;
  ask: AskOnSave;
}

/** The post or phase being edited, as it was saved. */
export interface SavedWork {
  id: string;
  version: number;
  /** Published or scheduled, rather than a draft. */
  isPublished: boolean;
  schedule: Schedule;
}

/** How one set of values reaches the API. */
export interface WorkRequest {
  api: WorkApi;
  files: FileJob[];
  /** None when there is no client to ask. */
  ask: ((id: string, body: AskApproval) => Promise<unknown>) | null;
  /** None when the editor isn't on the team, or left their own part as it was. */
  own: ((id: string) => Promise<unknown>) | null;
}

interface WorkFormOptions<V extends WorkValues, S extends string, K extends string> {
  form: UseFormReturn<V>;
  steps: readonly S[];
  fieldsOf: Record<S, readonly Path<V>[]>;
  step: S;
  onStep: (step: S) => void;
  saved?: SavedWork;
  fileKinds: readonly K[];
  /** Changes kept outside the form and its files, such as a new cover. */
  hasOtherChanges?: boolean;
  requestOf: (values: V, files: Record<K, FileChanges>) => WorkRequest;
  /** What to reload once saved. */
  queryKey: QueryKey;
  open: (id: string) => Promise<void>;
}

const noSchedule: Schedule = { date: "", time: "" };

/**
 * What the post and phase forms share: one set of pending uploads through
 * every step, and saving as a draft, publishing, or asking the client first.
 */
export function useWorkForm<V extends WorkValues, S extends string, K extends string>(
  options: WorkFormOptions<V, S, K>,
) {
  const { form, saved, fileKinds, requestOf } = options;
  const clock = useAgencyClock();
  const [files, setFiles] = useState(() => noChangesTo(fileKinds));
  const { failed, goTo, openFirstFailed } = useStepNavigation(options);
  const unsaved = useUnsavedWork(
    form.formState.isDirty || Boolean(options.hasOtherChanges) || hasFileChanges(files),
  );
  const save = useSaveWork({
    queryKey: options.queryKey,
    onSaved: unsaved.release,
    open: options.open,
  });

  const isPublished = saved?.isPublished ?? false;
  const savedSchedule = saved?.schedule ?? noSchedule;
  // The form's own type hides the fields every one of them has.
  const watched = (form as unknown as UseFormReturn<WorkValues>).watch(["date", "time", "ask"]);
  const [date, time, ask] = watched;
  const before = standingOf(isPublished, savedSchedule, clock());

  function send(values: V, intent: SaveIntent) {
    const { api, files: jobs, ask: askClient, own } = requestOf(values, files);
    const now = clock();
    const held = heldSchedule({
      before: { standing: standingOf(isPublished, savedSchedule, now), schedule: savedSchedule },
      after: standingOf(intent === "publish", values, now),
      schedule: values,
    });
    save.mutate({
      title: values.title,
      api,
      saved,
      schedule: scheduleBody(values, intent),
      held: jobs.some((job) => job.clientSees) ? held : null,
      files: jobs,
      ask: askClient && values.ask.wanted ? (id) => askClient(id, askBodyOf(values.ask)) : null,
      own,
    });
  }

  const saveAs = (intent: SaveIntent) =>
    void form.handleSubmit((values) => send(values, intent), openFirstFailed)();

  return {
    failed,
    goTo,
    files,
    onFiles: (kind: K) => (changes: FileChanges) =>
      setFiles((current) => ({ ...current, [kind]: changes })),
    before,
    after: standingOf(true, { date, time }, clock()),
    /** The client is asked first, so this save doesn't publish. */
    isAsking: ask.wanted && before === "draft",
    unsaved,
    pending: save.isPending,
    error: save.error,
    saveAs,
    /** Saves it as it stands: a draft stays one, and what is out stays out. */
    keep: () => saveAs(isPublished ? "publish" : "draft"),
  };
}
