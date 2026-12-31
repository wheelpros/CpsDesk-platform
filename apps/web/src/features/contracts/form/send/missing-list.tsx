import type { ContractBlank } from "@cpsdesk/contracts";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { partOf } from "../parts/form-part";

interface MissingListProps {
  blanks: readonly ContractBlank[];
  /** Opens the question where it is written. */
  onOpen: (blank: ContractBlank) => void;
}

/** What has to be written before the contract can go, or that nothing is. */
export function MissingList({ blanks, onOpen }: MissingListProps) {
  const { t } = useTranslation();
  if (!blanks.length) {
    return (
      <p className="flex items-center gap-2.5 rounded-control bg-success-soft px-4 py-3 text-sm text-success">
        <CircleCheck aria-hidden className="size-4.5 shrink-0" />
        {t("contracts.form.send.allSet")}
      </p>
    );
  }
  return (
    <div className="flex items-start gap-2.5 rounded-control bg-warn-soft px-4 py-3 text-sm text-warn">
      <TriangleAlert aria-hidden className="mt-0.5 size-4.5 shrink-0" />
      <div className="grid gap-1">
        <p className="font-bold">{t("contracts.form.send.missing")}</p>
        <ul className="grid justify-items-start gap-1">
          {blanks.map((blank) => (
            <li key={partOf(blank)}>
              <button
                type="button"
                onClick={() => onOpen(blank)}
                className="min-h-6 text-start underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-focus/30"
              >
                <BlankName blank={blank} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function BlankName({ blank }: { blank: ContractBlank }) {
  const { t } = useTranslation();
  if ("id" in blank) return t(`contracts.form.more.own.${blank.input}`);
  const { part } = blank;
  if (part === "title" || part === "startsOn" || part === "endsOn") return t(`contracts.${part}`);
  return t(`contracts.paper.fields.${part}`);
}
