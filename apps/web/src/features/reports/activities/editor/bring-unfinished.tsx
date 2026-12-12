import { useMutation } from "@tanstack/react-query";
import { Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { reportsApi } from "../../reports-api";
import type { Planned } from "../activity-values";

/** Adds what wasn't done on the last report the person sent. */
export function BringUnfinished({ onLoad }: { onLoad: (activities: readonly Planned[]) => void }) {
  const { t } = useTranslation();
  const unfinished = useMutation({
    mutationFn: reportsApi.unfinished,
    onSuccess: ({ items }) => {
      if (!items.length) return toast.info(t("reports.activity.nothingUnfinished"));
      onLoad(items);
      toast.success(t("reports.activity.brought", { count: items.length }));
    },
    onError: (error) => toast.error(errorMessage(error, t, {}, "errors.loadFailed")),
  });
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={unfinished.isPending}
      aria-busy={unfinished.isPending}
      onClick={() => unfinished.mutate()}
    >
      <Undo2 aria-hidden className="rtl:-scale-x-100" />
      {t("reports.activity.bringUnfinished")}
    </Button>
  );
}
