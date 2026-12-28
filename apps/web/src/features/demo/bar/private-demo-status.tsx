import type { Agency } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useNow } from "@/shared/calendar/use-now";
import { Button } from "@/shared/ui/button";
import { demoAllowanceQuery } from "../demo-api";
import { pageAllowance } from "./page-allowance";
import { timeLeft } from "../time-left";

/** The time left, what can still be done on this page, and the way to reach us. */
export function PrivateDemoStatus({ copy }: { copy: NonNullable<Agency["demoCopy"]> }) {
  const { t } = useTranslation();
  const { unit, count } = timeLeft(copy.endsAt, useNow());
  return (
    <>
      <PageAllowance />
      <div className="flex w-full items-center justify-between gap-4 tablet:ms-auto tablet:w-auto">
        <span className="font-bold">
          {t(unit === "days" ? "demo.daysLeft" : "demo.hoursLeft", { count })}
        </span>
        <Button asChild variant="secondary" size="sm">
          <a href={copy.contactUrl} target="_blank" rel="noreferrer">
            {t("demo.talkToUs")}
          </a>
        </Button>
      </div>
    </>
  );
}

function PageAllowance() {
  const { t } = useTranslation();
  const counter = pageAllowance(useLocation().pathname);
  const { data: allowance } = useQuery(demoAllowanceQuery);
  if (counter === "look-only") return <p>{t("demo.lookOnly")}</p>;
  const left = counter && allowance?.[counter];
  return left ? <p>{t("demo.allowance", { ...left })}</p> : null;
}
