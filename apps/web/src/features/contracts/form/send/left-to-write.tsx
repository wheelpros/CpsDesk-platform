import type { ContractBlank } from "@cpsdesk/contracts";
import { ChevronRight, CircleCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatList } from "@/shared/lib/lists";
import { Card } from "@/shared/ui/card";
import { placeName } from "../parts/contract-place";
import { blanksByStep, CONTRACT_STEPS } from "../steps/contract-steps";

interface LeftToWriteProps {
  blanks: readonly ContractBlank[];
  /** Opens the question where it is written. */
  onOpen: (blank: ContractBlank) => void;
}

/** The questions that still miss an answer before the contract can go, or that none does. */
export function LeftToWrite({ blanks, onOpen }: LeftToWriteProps) {
  const { t, i18n } = useTranslation();
  if (!blanks.length) {
    return (
      <p className="flex items-center gap-2.5 rounded-control bg-success-soft px-4 py-3 text-sm text-success">
        <CircleCheck aria-hidden className="size-4.5 shrink-0" />
        {t("contracts.form.send.allSet")}
      </p>
    );
  }
  return (
    <Card aria-labelledby="contract-left">
      <h3
        id="contract-left"
        className="border-b border-line px-4 py-4 text-[16px] font-bold tablet:px-6"
      >
        {t("contracts.form.send.left", { count: blanks.length })}
      </h3>
      <ul aria-labelledby="contract-left" className="divide-y divide-line">
        {blanksByStep(blanks).map(({ step, first, missing }) => (
          <li key={step}>
            <button
              type="button"
              onClick={() => onOpen(first)}
              className="group flex w-full items-center gap-3 px-4 py-3.5 text-start outline-none hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-focus/30 focus-visible:ring-inset tablet:px-6"
            >
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-full bg-field text-[13px] font-extrabold tabular-nums"
              >
                {CONTRACT_STEPS.indexOf(step) + 1}
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="font-bold">{t(`contracts.form.steps.${step}.question`)}</span>
                <span className="text-[13px] text-ink-muted">
                  {formatList(
                    missing.map((blank) => placeName(t, blank)),
                    i18n.language,
                  )}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-brand">
                <span className="max-tablet:sr-only">{t("contracts.form.send.fillIn")}</span>
                <ChevronRight
                  aria-hidden
                  className="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
