import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import type { CollectionRecord } from "@/shared/ui/collection/collection-record";
import { RecordName, recordNameClassName } from "@/shared/ui/collection/record-name";
import { sizeOf } from "@/shared/ui/file-list";
import { FileArt, type ArtFile } from "../file-art";

export interface ShownFile extends ArtFile {
  id: string;
  name: string;
  sizeBytes: number;
}

interface FileDetails {
  /** When it was added or shared. */
  date: string;
  /** Which folder it is in, while looking at all of them. */
  folder?: string;
  status?: ReactNode;
  actions: ReactNode;
  onOpen: () => void;
}

/** Draws a file as a record of the shared list, the same for staff, clients and a client's profile. */
export function useFileRecord() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (file: ShownFile, details: FileDetails): CollectionRecord => ({
    id: file.id,
    picture: {
      card: <FileArt file={file} className="size-full" iconClassName="size-10" />,
      row: <FileArt file={file} className="size-full" iconClassName="size-5" />,
    },
    name: (
      <button
        type="button"
        className={recordNameClassName}
        aria-label={t("files.open", { name: file.name })}
        onClick={details.onOpen}
      >
        <RecordName name={file.name} />
      </button>
    ),
    facts: (
      <>
        {details.folder && (
          <>
            <bdi>{details.folder}</bdi> ·{" "}
          </>
        )}
        <span dir="ltr">{sizeOf(file.sizeBytes, t)}</span>
      </>
    ),
    kind: t(`files.kind.${file.kind}`),
    date: t("files.added", { date: formatDate(details.date) }),
    status: details.status,
    actions: details.actions,
  });
}
