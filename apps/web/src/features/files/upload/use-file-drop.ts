import { LIBRARY_ACCEPT, LIBRARY_FILE_MAX_BYTES, LIBRARY_UPLOAD_LIMIT } from "@cpsdesk/contracts";
import { useDropzone, type FileRejection } from "react-dropzone";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";

const REASONS: Record<string, string> = {
  "file-too-large": "files.errors.tooBig",
  "file-invalid-type": "files.errors.type",
  "file-too-small": "files.errors.empty",
};

/** Choosing or dropping files: what can't be uploaded is said at once, the rest goes on. */
export function useFileDrop(onFiles: (files: File[]) => void, disabled = false) {
  const { t } = useTranslation();

  function reject(rejections: readonly FileRejection[]) {
    for (const { file, errors } of rejections) {
      const reason = REASONS[errors[0]?.code ?? ""] ?? "files.errors.upload";
      toast.error(`${isolate(file.name)}: ${t(reason)}`);
    }
  }

  return useDropzone({
    noClick: true,
    noKeyboard: true,
    disabled,
    accept: LIBRARY_ACCEPT,
    maxSize: LIBRARY_FILE_MAX_BYTES,
    minSize: 1,
    onDrop: (accepted, rejections) => {
      reject(rejections);
      if (accepted.length > LIBRARY_UPLOAD_LIMIT) {
        toast.error(t("files.errors.tooMany", { max: LIBRARY_UPLOAD_LIMIT }));
      }
      const files = accepted.slice(0, LIBRARY_UPLOAD_LIMIT);
      if (files.length) onFiles(files);
    },
  });
}
