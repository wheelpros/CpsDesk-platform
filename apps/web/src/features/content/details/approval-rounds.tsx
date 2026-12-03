import type { ApprovalRound } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/dates";

/** Every ask and how it ended, newest first. */
export function ApprovalRounds({ rounds }: { rounds: readonly ApprovalRound[] }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  if (!rounds.length) return null;
  return (
    <ol aria-label={t("content.approval.history")} className="grid gap-2">
      {rounds.map((round) => (
        <li key={round.id} className="grid gap-1 rounded-control bg-canvas px-3 py-2.5 text-[13px]">
          {/* A taken-back ask says who took it back; who asked is the same story twice. */}
          {round.outcome !== "withdrawn" && (
            <span className="text-ink-muted">
              {t("content.approval.askedBy", {
                name: round.askedBy ?? t("content.someone"),
                date: formatDate(round.askedAt.slice(0, 10)),
              })}
            </span>
          )}
          {round.note && (
            <p className="whitespace-pre-line">
              <bdi>{round.note}</bdi>
            </p>
          )}
          <span className="font-bold">
            {round.outcome
              ? t(`content.approval.outcome.${round.outcome}`, {
                  name: round.answeredBy ?? t("content.someone"),
                })
              : t("content.approval.open")}
          </span>
          {round.comment && (
            <p className="border-s-2 border-line ps-2.5 whitespace-pre-line">
              <bdi>{round.comment}</bdi>
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
