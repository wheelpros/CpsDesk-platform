import { MAX_LOGIN_SLIDES, type LoginSlide } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { toast } from "@/shared/ui/sonner";
import { moved } from "../ordered-list/moved";
import { SlidePreviewDialog } from "./dialog/slide-preview-dialog";
import { SlideDialog } from "./dialog/slide-dialog";
import { SlideRow } from "./slide-row";
import { slidesApi, slidesQuery } from "./slides-api";
import { useSlidesRefresh } from "./use-slides-refresh";

/** The pictures beside the sign-in form, in the order they play. */
export function SlidesSection() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const slides = useQuery(slidesQuery);
  const refresh = useSlidesRefresh();
  const [editing, setEditing] = useState<LoginSlide | "new" | null>(null);
  const [preview, setPreview] = useState(false);
  const reorder = useMutation({
    mutationFn: slidesApi.reorder,
    onSuccess: (next) => {
      queryClient.setQueryData(slidesQuery.queryKey, next);
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  const items = slides.data?.items ?? [];
  const full = items.length >= MAX_LOGIN_SLIDES;

  const move = (index: number, step: -1 | 1) =>
    reorder.mutate(moved(items, index, step).map((slide) => slide.id));

  return (
    <Card aria-labelledby="settings-slides">
      <CardHeader>
        <div>
          <CardTitle id="settings-slides">{t("settings.slides.title")}</CardTitle>
          <CardDescription>
            {t("settings.slides.description", { count: MAX_LOGIN_SLIDES })}
          </CardDescription>
        </div>
        <Button disabled={!slides.data || full} onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          {t("settings.slides.add")}
        </Button>
      </CardHeader>
      {slides.isPending && <LoadingRows />}
      {slides.isError && <LoadFailure error={slides.error} />}
      {slides.data && items.length === 0 && (
        <EmptyState
          icon={ImagePlus}
          title={t("settings.slides.emptyTitle")}
          body={t("settings.slides.emptyBody")}
        />
      )}
      {items.length > 0 && (
        <ol className="divide-y divide-line" aria-busy={reorder.isPending}>
          {items.map((slide, index) => (
            <SlideRow
              key={slide.id}
              slide={slide}
              position={{ index, count: items.length }}
              moving={reorder.isPending}
              onMove={(step) => move(index, step)}
              onEdit={() => setEditing(slide)}
            />
          ))}
        </ol>
      )}
      {full && (
        <p className="border-t border-line px-4 py-3.5 text-[13px] text-ink-muted tablet:px-6">
          {t("settings.slides.full", { count: MAX_LOGIN_SLIDES })}
        </p>
      )}
      {editing && (
        <SlideDialog
          slide={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setPreview(editing === "new");
            setEditing(null);
          }}
        />
      )}
      {preview && <SlidePreviewDialog close={() => setPreview(false)} />}
    </Card>
  );
}
