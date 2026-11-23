import type { StoredFile } from "@cpsdesk/contracts";
import { Download, FileText } from "lucide-react";
import { useTranslation } from "react-i18next";

const sizeOf = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Documents to download. The API checks again who may open each one. */
export function FileList({ files, empty }: { files: readonly StoredFile[]; empty: string }) {
  const { t } = useTranslation();
  if (!files.length) return <p className="text-[13px] text-ink-muted">{empty}</p>;
  return (
    <ul className="grid gap-1.5">
      {files.map((file) => (
        <li key={file.id}>
          <a
            href={file.url}
            download={file.name}
            className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-[13px] hover:bg-nav-hover"
            aria-label={t("projects.files.download", { name: file.name })}
          >
            <FileText className="size-4 shrink-0 text-ink-faint" aria-hidden />
            <bdi className="min-w-0 flex-1 truncate font-bold">{file.name}</bdi>
            <span className="text-xs text-ink-muted tabular-nums" dir="ltr">
              {sizeOf(file.sizeBytes)}
            </span>
            <Download className="size-4 shrink-0 text-ink-muted" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
