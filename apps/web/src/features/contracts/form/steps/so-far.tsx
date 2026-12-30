import { sectionsIn } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { useFormatDay } from "@/shared/lib/time/dates";
import { languageOption } from "@/shared/preferences/language-options";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { useContractForm } from "../draft/contract-form-context";
import type { ContractStep } from "./contract-steps";

/** The contract at a glance beside the questions, each line leading to where it is answered. */
export function SoFar({ onStep }: { onStep: (step: ContractStep) => void }) {
  const { t } = useTranslation();
  const formatDay = useFormatDay();
  const { draft, client } = useContractForm();
  const { title, type, language, endsOn, text } = draft;
  const price = text.fields.price?.trim();
  const facts: [step: ContractStep, label: string, value: ReactNode][] = [
    ["client", t("contracts.client.label"), <bdi>{client.name}</bdi>],
    ["name", t("contracts.title"), title.trim() && <bdi>{title}</bdi>],
    ["name", t("contracts.filters.type"), t(`contracts.type.${type}`)],
    ["name", t("contracts.language"), languageOption(language).name],
    ["money", t("contracts.value"), price && <bdi>{price}</bdi>],
    ["dates", t("contracts.endsOn"), endsOn && formatDay(endsOn)],
    ["more", t("contracts.form.sections"), sectionsIn(text.sections).length + text.own.length],
  ];
  return (
    <Card aria-labelledby="contract-so-far" className="self-start max-xl:hidden">
      <CardHeader className="py-4">
        <CardTitle id="contract-so-far" className="text-[16px]">
          {t("contracts.form.soFar")}
        </CardTitle>
      </CardHeader>
      <ul className="p-2">
        {facts.map(([step, label, value]) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => onStep(step)}
              className="grid min-h-11 w-full rounded-control px-3 py-2 text-start outline-none hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-focus/30"
            >
              <span className="text-xs text-ink-muted">{label}</span>
              <span className={cn("truncate text-sm font-bold", !value && "text-warn")}>
                {value || t("contracts.form.notSet")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
