import type { StoredFile } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ACCEPTED, type AcceptedFiles } from "./accepted-files";
import { FileTiles } from "./tiles/file-tiles";

export interface UploadTilesProps {
  /** The upload input's name, such as "Add team files". */
  uploadLabel: string;
  hint: string;
  accepts: AcceptedFiles;
  /** How many files the list holds. */
  limit: number;
  kept: readonly StoredFile[];
  /** Picked, but not saved yet. */
  added: readonly File[];
  onPick: (files: File[]) => void;
  /** Left out where saved files have to stay. */
  onRemoveKept?: (file: StoredFile) => void;
  onRemoveAdded?: (index: number) => void;
  disabled?: boolean;
}

/** Files as preview cards with an upload tile. Picked files are checked before they are handed over. */
export function UploadTiles(props: UploadTilesProps) {
  const { uploadLabel, hint, accepts, limit, kept, added, onPick, disabled } = props;
  const { t } = useTranslation();
  const [problem, setProblem] = useState<string | null>(null);
  const count = kept.length + added.length;

  function pick(files: FileList | null) {
    const picked = Array.from(files ?? []);
    if (!picked.length) return;
    const why =
      picked.length > limit - count
        ? "projects.files.tooMany"
        : picked.map(ACCEPTED[accepts].problem).find(Boolean);
    setProblem(why ?? null);
    if (!why) onPick(picked);
  }

  return (
    <div className="grid gap-3">
      <span className="text-xs text-ink-muted tabular-nums">
        {t("projects.files.count", { count, max: limit })}
      </span>
      <FileTiles
        kind={accepts === "images" ? "images" : "documents"}
        kept={kept}
        added={added}
        onRemoveKept={props.onRemoveKept}
        onRemoveAdded={props.onRemoveAdded}
        upload={
          count >= limit
            ? undefined
            : { accept: ACCEPTED[accepts].accept, label: uploadLabel, hint, onPick: pick }
        }
        disabled={disabled}
      />
      {problem && (
        <p role="alert" className="text-[13px] text-danger">
          {t(problem, { max: limit })}
        </p>
      )}
    </div>
  );
}
