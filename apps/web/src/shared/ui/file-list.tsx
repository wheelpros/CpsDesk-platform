import type { StoredFile } from "@cpsdesk/contracts";
import { Download, FileText } from "lucide-react";
import { useTranslation } from "react-i18next";

type T = ReturnType<typeof useTranslation>["t"];

export const sizeOf = (bytes: number, t: T) =>
  bytes < 1024 * 1024
    ? t("projects.files.sizeKb", { size: Math.max(1, Math.round(bytes / 1024)) })
    : t("projects.files.sizeMb", { size: (bytes / 1024 / 1024).toFixed(1) });

/** Documents to download. The API checks again who may open each one, and names the saved file. */
export function FileList({ files, empty }: { files: readonly StoredFile[]; empty: string }) {
  const { t } = useTranslation();
  if (!files.length) return <p className="text-[13px] text-ink-muted">{empty}</p>;
  return (
    <ul className="grid gap-1.5">
      {files.map((file) => (
        <li key={file.id}>
          <a
            href={file.url}
            download
            className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-[13px] hover:bg-nav-hover"
            aria-label={`${t("projects.files.download", { name: file.name })} ${sizeOf(file.sizeBytes, t)}`}
          >
            <FileText className="size-4 shrink-0 text-ink-faint" aria-hidden />
            <span className="min-w-0 flex-1 truncate font-bold">
              <bdi>{file.name}</bdi>
            </span>{" "}
            <span className="text-xs text-ink-muted tabular-nums">{sizeOf(file.sizeBytes, t)}</span>
            <Download className="size-4 shrink-0 text-ink-muted" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
