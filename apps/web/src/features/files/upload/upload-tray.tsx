import { RotateCcw, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import type { UploadItem } from "./uploads-context";

interface UploadTrayProps {
  items: readonly UploadItem[];
  onCancel: (item: UploadItem) => void;
  onRetry: (item: UploadItem) => void;
}

/** What is being uploaded, on every page until it is done. */
export function UploadTray({ items, onCancel, onRetry }: UploadTrayProps) {
  const { t } = useTranslation();
  if (!items.length) return null;
  return (
    <section
      aria-label={t("files.tray.title")}
      className="fixed end-4 bottom-4 z-40 w-85 max-w-[calc(100%-2rem)] rounded-panel border border-line bg-surface p-4 text-ink shadow-dialog"
    >
      <h2 className="mb-2.5 text-sm font-bold">{t("files.tray.title")}</h2>
      <ul className="grid max-h-60 gap-3 overflow-y-auto">
        {items.map((item) => (
          <UploadRow
            key={item.key}
            item={item}
            onCancel={() => onCancel(item)}
            onRetry={() => onRetry(item)}
          />
        ))}
      </ul>
    </section>
  );
}

interface UploadRowProps {
  item: UploadItem;
  onCancel: () => void;
  onRetry: () => void;
}

function UploadRow({ item, onCancel, onRetry }: UploadRowProps) {
  const { t } = useTranslation();
  const { name } = item.file;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 text-[13px]">
      <span className="flex min-w-0">
        <bdi className="truncate">{name}</bdi>
      </span>
      <span className="flex">
        {item.error && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onRetry}
            aria-label={t("files.tray.retry", { name })}
          >
            <RotateCcw aria-hidden />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onCancel}
          aria-label={t("files.tray.cancel", { name })}
        >
          <X aria-hidden />
        </Button>
      </span>
      {item.error ? (
        <p role="alert" className="col-span-2 text-xs text-danger">
          {item.error}
        </p>
      ) : (
        <progress
          max={100}
          value={item.progress}
          aria-label={name}
          className="col-span-2 h-1.5 w-full appearance-none overflow-hidden rounded-full bg-field [&::-moz-progress-bar]:bg-brand [&::-webkit-progress-bar]:bg-field [&::-webkit-progress-value]:bg-brand"
        />
      )}
    </li>
  );
}
