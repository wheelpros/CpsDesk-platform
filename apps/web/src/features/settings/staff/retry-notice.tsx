import type { UseQueryResult } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface RetryNoticeProps {
  message: string;
  query: Pick<UseQueryResult, "isFetching" | "refetch">;
}

/** Part of a form or filter that didn't load, which would otherwise look empty rather than broken. */
export function RetryNotice({ message, query }: RetryNoticeProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-danger">
      <span role="alert">{message}</span>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-busy={query.isFetching}
        onClick={() => void query.refetch()}
      >
        {t("shared.tryAgain")}
      </Button>
    </div>
  );
}
