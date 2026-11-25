import {
  apiErrorSchema,
  libraryFileSchema,
  type LibraryFile,
  type UploadOptions,
} from "@cpsdesk/contracts";
import { ApiRequestError } from "@/shared/lib/api";

interface SendFileInput {
  file: File;
  options: UploadOptions;
  onProgress: (percent: number) => void;
  signal: AbortSignal;
}

/** Uploads one file. XMLHttpRequest, because fetch doesn't report upload progress. */
export function sendFile({ file, options, onProgress, signal }: SendFileInput) {
  return new Promise<LibraryFile>((resolve, reject) => {
    const body = new FormData();
    // The API reads the options before the file's bytes, so they go first.
    body.append("options", JSON.stringify(options));
    body.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/library/files");
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status === 201) return resolve(libraryFileSchema.parse(xhr.response));
      const error = apiErrorSchema.safeParse(xhr.response).data?.error;
      reject(new ApiRequestError(xhr.status, error?.code ?? "network_error", error?.message ?? ""));
    };
    xhr.onerror = () => reject(new TypeError("Upload failed"));
    xhr.onabort = () => reject(new DOMException("Cancelled", "AbortError"));
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}
