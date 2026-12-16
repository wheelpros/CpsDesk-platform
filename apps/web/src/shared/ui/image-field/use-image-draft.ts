import { useState } from "react";
import { usePreview, type ImageChange } from "@/shared/ui/image-picker";
import { imageFileProblem } from "./image-file";

export type ImageDraft = ReturnType<typeof useImageDraft>;

/** A new image, or none, as it will look once saved. Nothing is sent from here. */
export function useImageDraft(savedUrl: string | null) {
  const [change, setChange] = useState<ImageChange>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const preview = usePreview(change && "file" in change ? change.file : null);

  function pick(file: File | undefined) {
    if (!file) return;
    const why = imageFileProblem(file);
    setProblem(why);
    if (!why) setChange({ file });
  }

  function remove() {
    setProblem(null);
    setChange(savedUrl ? { remove: true } : null);
  }

  function reset() {
    setProblem(null);
    setChange(null);
  }

  return {
    change,
    problem,
    shown: preview ?? (change && "remove" in change ? null : savedUrl),
    pick,
    remove,
    reset,
  };
}
