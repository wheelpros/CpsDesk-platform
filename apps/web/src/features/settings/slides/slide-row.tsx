import type { LoginSlide } from "@cpsdesk/contracts";
import { ArrowDown, ArrowUp, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { RemoveSlideButton } from "./remove-slide-button";

interface SlideRowProps {
  slide: LoginSlide;
  position: { index: number; count: number };
  moving: boolean;
  onMove: (step: -1 | 1) => void;
  onEdit: () => void;
}

export function SlideRow({ slide, position, moving, onMove, onEdit }: SlideRowProps) {
  const { t } = useTranslation();
  const { index, count } = position;
  const named = { title: slide.title };
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 py-4 tablet:grid-cols-[auto_minmax(0,1fr)_auto] tablet:px-6">
      <img
        src={slide.imageUrl}
        alt=""
        className="aspect-video w-24 rounded-lg border border-line object-cover tablet:w-32"
      />
      <div className="grid min-w-0 gap-1">
        <span className="flex flex-wrap items-center gap-2 text-[15px] font-bold">
          <bdi className="truncate">{slide.title}</bdi>
          {slide.hidden && <Badge variant="warn">{t("settings.slides.hidden")}</Badge>}
        </span>
        {slide.subtitle && (
          <bdi className="line-clamp-2 text-[13px] text-ink-muted">{slide.subtitle}</bdi>
        )}
      </div>
      <div className="col-span-2 flex flex-wrap gap-1.5 tablet:col-span-1">
        <Button
          variant="ghost"
          size="icon"
          disabled={moving || index === 0}
          onClick={() => onMove(-1)}
          aria-label={t("settings.slides.moveUp", named)}
          title={t("settings.slides.moveUp", named)}
        >
          <ArrowUp aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={moving || index === count - 1}
          onClick={() => onMove(1)}
          aria-label={t("settings.slides.moveDown", named)}
          title={t("settings.slides.moveDown", named)}
        >
          <ArrowDown aria-hidden />
        </Button>
        <Button variant="secondary" size="sm" className="h-10" onClick={onEdit}>
          <Pencil aria-hidden />
          {t("settings.slides.edit")}
        </Button>
        <RemoveSlideButton slide={slide} />
      </div>
    </li>
  );
}
