import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { sizeOf } from "@/shared/ui/file-list";
import { useFormatDate } from "@/shared/lib/time/dates";
import { FileArt, type ArtFile } from "../file-art";
import type { CollectionView } from "@/shared/ui/view-switch";

export interface ShownFile extends ArtFile {
  id: string;
  name: string;
  sizeBytes: number;
}

interface FileCollectionProps<T extends ShownFile> {
  files: readonly T[];
  view: CollectionView;
  label: string;
  dateOf: (file: T) => string;
  onOpen: (file: T) => void;
  /** Badges and lines under the name. */
  details: (file: T) => ReactNode;
  actions: (file: T) => ReactNode;
}

/** The files as cards or rows. Cards in a row line their buttons up at the bottom. */
export function FileCollection<T extends ShownFile>(props: FileCollectionProps<T>) {
  const { files, view, label } = props;
  return view === "grid" ? (
    <ul
      aria-label={label}
      className="grid grid-cols-2 gap-2.5 tablet:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] tablet:gap-3"
    >
      {files.map((file) => (
        <FileCard key={file.id} file={file} {...props} />
      ))}
    </ul>
  ) : (
    <ul
      aria-label={label}
      className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface"
    >
      {files.map((file) => (
        <FileRow key={file.id} file={file} {...props} />
      ))}
    </ul>
  );
}

type ItemProps<T extends ShownFile> = FileCollectionProps<T> & { file: T };

function FileCard<T extends ShownFile>({ file, onOpen, details, actions, dateOf }: ItemProps<T>) {
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-panel border border-line bg-surface transition-shadow hover:shadow-card">
      <OpenButton file={file} onOpen={onOpen} className="h-28 w-full outline-offset-[-2px]">
        <FileArt file={file} className="size-full" iconClassName="size-10" />
      </OpenButton>
      <div className="flex flex-1 flex-col gap-1.5 p-3 pb-1.5">
        <FileName name={file.name} />
        <FileFacts file={file} date={dateOf(file)} />
        {details(file)}
        <div className="mt-auto flex items-center justify-between pt-1">{actions(file)}</div>
      </div>
    </li>
  );
}

function FileRow<T extends ShownFile>({ file, onOpen, details, actions, dateOf }: ItemProps<T>) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-2.5">
      <OpenButton file={file} onOpen={onOpen} className="size-10 rounded-control">
        <FileArt file={file} className="size-10 rounded-control" iconClassName="size-5" />
      </OpenButton>
      <div className="grid min-w-0 gap-1 tablet:grid-cols-[minmax(0,1fr)_auto] tablet:items-center tablet:gap-4">
        <div className="grid min-w-0 gap-0.5">
          <FileName name={file.name} />
          <FileFacts file={file} date={dateOf(file)} />
        </div>
        <div className="flex min-w-0 flex-col gap-1 tablet:max-w-64">{details(file)}</div>
      </div>
      <div className="flex items-center">{actions(file)}</div>
    </li>
  );
}

interface OpenButtonProps<T extends ShownFile> {
  file: T;
  onOpen: (file: T) => void;
  className?: string;
  children: ReactNode;
}

function OpenButton<T extends ShownFile>({
  file,
  onOpen,
  className,
  children,
}: OpenButtonProps<T>) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={() => onOpen(file)}
      aria-label={t("files.open", { name: file.name })}
      className={className}
    >
      {children}
    </button>
  );
}

/** One line, cut with an ellipsis at its own end whichever way it reads. */
function FileName({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 text-[13px] font-bold" title={name}>
      <bdi className="truncate">{name}</bdi>
    </span>
  );
}

function FileFacts({ file, date }: { file: ShownFile; date: string }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <span className="text-xs text-ink-muted">
      <span dir="ltr">{sizeOf(file.sizeBytes, t)}</span> · {formatDate(date)}
    </span>
  );
}
