import type { ContractEvent } from "@cpsdesk/contracts";
import {
  Eye,
  FilePenLine,
  MessageCircle,
  Pencil,
  Send,
  Signature,
  Undo2,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { useContractMoment } from "../../look/use-contract-moment";

const ICONS: Record<ContractEvent["kind"], LucideIcon> = {
  created: FilePenLine,
  uploaded: Upload,
  sent: Send,
  opened: Eye,
  changes_requested: MessageCircle,
  taken_back: Undo2,
  signed: Signature,
  corrected: Pencil,
};

/** Everything that happened to the contract, newest first. */
export function ContractHistory({ history }: { history: readonly ContractEvent[] }) {
  const { t } = useTranslation();
  const momentOf = useContractMoment();
  return (
    <DetailPanel id="contract-history" title={t("contracts.page.history")}>
      <ol className="grid gap-4">
        {history.map(({ kind, by, at, note }) => {
          const Icon = ICONS[kind];
          return (
            <li key={`${kind}-${at}`} className="flex items-start gap-3 text-sm">
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full bg-field"
              >
                <Icon className="size-4" />
              </span>
              <span className="grid gap-0.5">
                <span>
                  <b>
                    <bdi>{by}</bdi>
                  </b>{" "}
                  {t(`contracts.history.${kind}`)}
                </span>
                {note && (
                  <span className="whitespace-pre-line text-ink-muted">
                    <bdi>{note}</bdi>
                  </span>
                )}
                <time dateTime={at} className="text-xs text-ink-muted">
                  {momentOf(at)}
                </time>
              </span>
            </li>
          );
        })}
      </ol>
    </DetailPanel>
  );
}
