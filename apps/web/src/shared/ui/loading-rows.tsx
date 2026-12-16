import { useTranslation } from "react-i18next";
import { Skeleton } from "@/shared/ui/skeleton";

/** Placeholder rows while a list loads. */
export function LoadingRows({ rows = 3 }: { rows?: number }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-3 px-6 py-5">
      <span role="status" className="sr-only">
        {t("loading")}
      </span>
      {Array.from({ length: rows }, (_, row) => (
        <Skeleton key={row} className="h-6" />
      ))}
    </div>
  );
}
