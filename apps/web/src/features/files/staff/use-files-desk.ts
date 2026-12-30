import { useState } from "react";
import { useFileDrop } from "../upload/use-file-drop";

/** What the page header's buttons start and the Files tab finishes: an upload, or a new folder. */
export function useFilesDesk(open: boolean) {
  const [chosen, setChosen] = useState<File[]>([]);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const drop = useFileDrop(setChosen, !open);
  return {
    drop,
    chosen,
    clearChosen: () => setChosen([]),
    creatingFolder,
    setCreatingFolder,
  };
}

export type FilesDesk = ReturnType<typeof useFilesDesk>;
