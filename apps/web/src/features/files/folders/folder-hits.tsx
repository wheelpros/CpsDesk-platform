import { Folder } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface FolderHitsProps {
  hits: readonly { id: string; name: string }[];
  onPick: (id: string) => void;
}

/** Folders whose name the search matches, to jump to. */
export function FolderHits({ hits, onPick }: FolderHitsProps) {
  const { t } = useTranslation();
  if (!hits.length) return null;
  return (
    <ul aria-label={t("files.folders.matches")} className="flex flex-wrap gap-2">
      {hits.map((hit) => (
        <li key={hit.id} className="min-w-0">
          <Button variant="soft" size="sm" className="max-w-full" onClick={() => onPick(hit.id)}>
            <Folder aria-hidden />
            <bdi className="truncate">{hit.name}</bdi>
          </Button>
        </li>
      ))}
    </ul>
  );
}
