import type { FormPage } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { sinceText } from "../common/since";

interface LongestInReviewProps {
  page: FormPage;
  reviews: boolean;
  onOpen: (id: string) => void;
}

export function LongestInReview({ page, reviews, onOpen }: LongestInReviewProps) {
  const { t } = useTranslation();
  const form = page.longestInReview;
  return (
    <div className="col-span-full flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl bg-field p-3.5 tablet:p-4.5 xl:col-span-1 xl:grid xl:content-center xl:justify-items-start">
      <div className="grid min-w-0 flex-1 gap-1">
        <p className="text-[13px] text-ink/80">{t("forms.summary.longest")}</p>
        <p className="text-lg font-bold xl:text-2xl">
          {form ? sinceText(form.since, t) : t("forms.summary.clear")}
        </p>
        {form ? (
          <>
            <p className="line-clamp-2 text-sm">
              <bdi>{form.title}</bdi>
            </p>
            <p className="truncate text-[13px] text-ink/80">
              <bdi>{form.clientName}</bdi>
            </p>
          </>
        ) : (
          <p className="text-sm">{t("forms.summary.nothing")}</p>
        )}
      </div>
      {form && (
        <Button
          variant={reviews ? "primary" : "secondary"}
          className="h-11 xl:mt-2"
          onClick={() => onOpen(form.id)}
        >
          {t(reviews ? "forms.summary.review" : "forms.summary.view")}
        </Button>
      )}
    </div>
  );
}
