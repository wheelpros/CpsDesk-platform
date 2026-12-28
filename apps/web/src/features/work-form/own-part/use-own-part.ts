import { zodResolver } from "@hookform/resolvers/zod";
import {
  missingInputs,
  type AssignmentStatus,
  type InputLock,
  type InputState,
} from "@cpsdesk/contracts";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { fieldsFromEstimate } from "@/shared/estimates/estimate-duration";
import type { EstimateValue } from "@/shared/estimates/own-estimate";
import { hasFileChanges, noChangesTo, type FileChanges } from "@/shared/ui/files/files-field";
import { toast } from "@/shared/ui/sonner";
import { useUnsavedWork } from "@/shared/ui/use-unsaved-work";
import {
  ownPartBodyOf,
  ownPartForm,
  ownPartValuesOf,
  type OwnPartBody,
  type OwnPartValues,
  type OwnTexts,
  type OwnWork,
  type TextLimits,
} from "./own-part-schema";
import { FilesNotSent, sendFiles, type FileList } from "./send-files";

interface OwnPartOptions<Input extends string, Kind extends Input> {
  part: OwnWork & { inputs: readonly Input[] };
  lock: InputLock | null;
  /** The texts as saved, and which input the rich one is. */
  texts: OwnTexts;
  textInput: Input;
  limits: TextLimits;
  /** The inputs that are files, as they were saved. */
  files: Record<Kind, FileList>;
  stateOf: (texts: OwnTexts, files: Record<Kind, FileChanges>) => InputState<Input>;
  save: (part: OwnPartBody) => Promise<unknown>;
  /** What to reload once saved. */
  queryKey: QueryKey;
  open: () => Promise<void>;
}

/** A teammate's own part of a post or a phase: their inputs, progress, estimate and note, saved at once. */
export function useOwnPart<Input extends string, Kind extends Input>(
  options: OwnPartOptions<Input, Kind>,
) {
  const { part, lock, files: lists, queryKey } = options;
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [opened] = useState(options.texts);
  const [files, setFiles] = useState(() => noChangesTo(Object.keys(lists) as Kind[]));
  const form = useForm<OwnPartValues>({
    resolver: zodResolver(ownPartForm(part, options.limits)),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: ownPartValuesOf(part, opened),
  });
  const { getValues, setValue, watch } = form;
  const [text, link, status] = watch(["text", "link", "status"]);
  const given: readonly Input[] = lock ? [] : part.inputs;
  const isGiven = (input: string) => given.some((each) => each === input);
  const state = options.stateOf({ text, link: link.trim() || null }, files);
  const missing = status === "done" ? missingInputs(given, state) : [];
  const unsaved = useUnsavedWork(form.formState.isDirty || hasFileChanges(files));

  // Filling something in is starting, until they say otherwise.
  const hasChosen = useRef(false);
  const start = useCallback(() => {
    if (!hasChosen.current && getValues("status") === "todo") {
      setValue("status", "in_progress", { shouldDirty: true });
    }
  }, [getValues, setValue]);
  useEffect(() => {
    const { unsubscribe } = watch((_values, { name }) => {
      if (name === "text" || name === "link") start();
    });
    return unsubscribe;
  }, [watch, start]);

  const save = useMutation({
    mutationFn: async (values: OwnPartValues) => {
      const open = Object.fromEntries(
        Object.entries<FileChanges>(files).filter(([kind]) => isGiven(kind)),
      ) as Record<Kind, FileChanges>;
      const { left, failedNames } = await sendFiles(open, lists);
      setFiles((current) => ({ ...current, ...left }));
      if (failedNames.length) throw new FilesNotSent(failedNames);
      const gives = { text: isGiven(options.textInput), link: isGiven("link") };
      await options.save(ownPartBodyOf(values, { part, opened, gives }));
    },
    onSuccess: async () => {
      toast.success(t("workInputs.saved"));
      unsaved.release();
      await queryClient.invalidateQueries({ queryKey });
      await options.open();
    },
    // What went through, or changed meanwhile, shows beside what is still to save.
    onError: () => queryClient.invalidateQueries({ queryKey }),
  });

  return {
    form,
    files,
    onFiles: (kind: Kind) => (changes: FileChanges) => {
      setFiles((current) => ({ ...current, [kind]: changes }));
      start();
    },
    isGiven: (input: Input) => isGiven(input),
    onStatus: (next: AssignmentStatus) => {
      hasChosen.current = true;
      setValue("status", next, { shouldDirty: true });
      form.clearErrors("estimate");
      // Work that hasn't started takes no estimate, so none is left looking saved.
      if (next === "todo") setValue("estimate", fieldsFromEstimate(part.estimateMinutes));
    },
    onEstimate: (estimate: EstimateValue) => {
      setValue("estimate", estimate, { shouldDirty: true });
      form.clearErrors("estimate");
      if (getValues("status") === "todo") setValue("status", "in_progress", { shouldDirty: true });
    },
    /** What stops them from choosing Done, once they have tried to. */
    missing: form.formState.isSubmitted ? missing : [],
    unsaved,
    pending: save.isPending,
    error: save.error,
    submit: () =>
      void form.handleSubmit((values) => {
        if (missing.length) form.setFocus("status");
        else save.mutate(values);
      })(),
  };
}

export type OwnPartWork = Pick<
  ReturnType<typeof useOwnPart>,
  "form" | "onStatus" | "onEstimate" | "unsaved" | "pending" | "error" | "submit"
>;
