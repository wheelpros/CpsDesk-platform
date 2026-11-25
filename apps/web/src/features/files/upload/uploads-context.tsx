import type { TeamAudience } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { filesApi } from "../files-api";
import { refreshFiles } from "../files-queries";
import { sendFile } from "./send-file";
import { runLimited } from "./upload-queue";
import { UploadTray } from "./upload-tray";

const AT_ONCE = 3;

export interface UploadPlan {
  folderId: string | null;
  team: TeamAudience;
  clientIds: string[];
}

export interface UploadItem {
  key: string;
  file: File;
  plan: UploadPlan;
  progress: number;
  /** Why it stopped, in the reader's language. */
  error: string | null;
}

interface Uploads {
  start: (files: readonly File[], plan: UploadPlan) => void;
}

const UploadsContext = createContext<Uploads | null>(null);

export function useUploads(): Uploads {
  const uploads = useContext(UploadsContext);
  if (!uploads) throw new Error("useUploads outside UploadsProvider");
  return uploads;
}

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

/**
 * Uploads carry on while the person moves between pages, and stop when they
 * sign out. Clients are shared with once a batch is up, so they get one email.
 */
export function UploadsProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [items, setItems] = useState<UploadItem[]>([]);
  const controllers = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const running = controllers.current;
    return () => running.forEach((controller) => controller.abort());
  }, []);

  const patch = useCallback((key: string, change: Partial<UploadItem>) => {
    setItems((list) => list.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }, []);
  const drop = useCallback((key: string) => {
    controllers.current.delete(key);
    setItems((list) => list.filter((item) => item.key !== key));
  }, []);

  /** The new file's id, or null when it failed or was cancelled. */
  const uploadOne = useCallback(
    async ({ key, file, plan }: UploadItem): Promise<string | null> => {
      const controller = controllers.current.get(key);
      if (!controller || controller.signal.aborted) return null;
      try {
        const saved = await sendFile({
          file,
          options: { folderId: plan.folderId, team: plan.team },
          onProgress: (progress) => patch(key, { progress }),
          signal: controller.signal,
        });
        drop(key);
        return saved.id;
      } catch (error) {
        if (isAbort(error)) drop(key);
        else {
          const reasons = { 413: "files.errors.tooBig", 415: "files.errors.type" };
          patch(key, { error: errorMessage(error, t, reasons, "files.errors.upload") });
        }
        return null;
      }
    },
    [drop, patch, t],
  );

  const run = useCallback(
    async (batch: readonly UploadItem[]) => {
      for (const item of batch) controllers.current.set(item.key, new AbortController());
      const saved: string[] = [];
      const jobs = batch.map((item) => async () => {
        const id = await uploadOne(item);
        if (id) saved.push(id);
      });
      await runLimited(jobs, AT_ONCE);
      const clientIds = batch[0]?.plan.clientIds ?? [];
      if (saved.length) {
        try {
          if (clientIds.length) await filesApi.share({ fileIds: saved, clientIds });
          toast.success(t("files.toast.uploaded", { count: saved.length }));
        } catch {
          toast.error(t("files.errors.sharedLater", { count: saved.length }));
        }
        await refreshFiles(queryClient);
      }
    },
    [queryClient, t, uploadOne],
  );

  const start = useCallback(
    (files: readonly File[], plan: UploadPlan) => {
      const batch = files.map((file) => ({
        key: crypto.randomUUID(),
        file,
        plan,
        progress: 0,
        error: null,
      }));
      setItems((list) => [...list, ...batch]);
      void run(batch);
    },
    [run],
  );
  const retry = useCallback(
    (item: UploadItem) => {
      patch(item.key, { error: null, progress: 0 });
      void run([item]);
    },
    [patch, run],
  );
  const cancel = useCallback(
    (item: UploadItem) => {
      controllers.current.get(item.key)?.abort();
      drop(item.key);
      toast.warning(t("files.toast.uploadStopped", { name: isolate(item.file.name) }));
    },
    [drop, t],
  );

  const value = useMemo(() => ({ start }), [start]);
  return (
    <UploadsContext.Provider value={value}>
      {children}
      <UploadTray items={items} onCancel={cancel} onRetry={retry} />
    </UploadsContext.Provider>
  );
}
