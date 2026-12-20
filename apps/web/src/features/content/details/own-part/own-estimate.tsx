import type { StaffPost } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { contentApi } from "../../content-api";
import { EstimateDialog } from "./estimate-dialog";
import { EstimateLine } from "./estimate-line";
import { useRefreshContent } from "./use-refresh-content";

interface OwnEstimateProps {
  postId: string;
  part: StaffPost["teammates"][number];
}

/** The viewer's own estimate, which they may add or change only while their part is in progress. */
export function OwnEstimate({ postId, part }: OwnEstimateProps) {
  const { t } = useTranslation();
  const refresh = useRefreshContent();
  const trigger = useRef<HTMLButtonElement>(null);
  const [editing, setEditing] = useState(false);
  const save = useMutation({
    mutationFn: (minutes: number) => contentApi.setMyEstimate(postId, minutes),
    onSuccess: async () => {
      setEditing(false);
      toast.success(t("content.form.estimateSaved"));
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  if (part.status !== "in_progress") return <EstimateLine {...part} />;
  const isNew = part.estimateMinutes === null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <EstimateLine {...part} />
      <button
        ref={trigger}
        type="button"
        className="min-h-6 text-xs font-bold text-brand hover:underline"
        aria-label={isNew ? undefined : t("content.form.changeEstimateTitle")}
        onClick={() => setEditing(true)}
      >
        {t(isNew ? "content.form.addEstimate" : "content.form.changeEstimate")}
      </button>
      {editing && (
        <EstimateDialog
          title={t(isNew ? "content.form.addEstimate" : "content.form.changeEstimateTitle")}
          action={t("content.form.saveEstimate")}
          current={part.estimateMinutes}
          restoreFocus={() => trigger.current?.focus({ preventScroll: true })}
          pending={save.isPending}
          close={() => setEditing(false)}
          submit={(minutes) => save.mutate(minutes)}
        />
      )}
    </div>
  );
}
