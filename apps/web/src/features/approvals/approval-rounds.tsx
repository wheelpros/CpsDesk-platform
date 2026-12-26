import type { ApprovalRound } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";

/** The asks worth showing: one taken back never reached the client's answer. */
export const shownRounds = (rounds: readonly ApprovalRound[]) =>
  rounds.filter((round) => round.outcome !== "withdrawn");

/** The asks and the client's answers, newest first. */
export function ApprovalRounds({ rounds: all }: { rounds: readonly ApprovalRound[] }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const rounds = shownRounds(all);
  if (!rounds.length) return null;
  return (
    <ol aria-label={t("approvals.history")} className="grid gap-2">
      {rounds.map((round) => (
        <li key={round.id} className="grid gap-1 rounded-control bg-canvas px-3 py-2.5 text-[13px]">
          <span className="text-ink-muted">
            {t("approvals.askedBy", {
              name: round.askedBy ?? t("approvals.someone"),
              date: formatDate(round.askedAt.slice(0, 10)),
            })}
          </span>
          {round.revisedAt && (
            <span className="text-ink-muted">
              {t("approvals.updatedOn", { date: formatDate(round.revisedAt.slice(0, 10)) })}
            </span>
          )}
          {round.note && (
            <p className="whitespace-pre-line">
              <bdi>{round.note}</bdi>
            </p>
          )}
          <span className="font-bold">
            {round.outcome
              ? t(`approvals.outcome.${round.outcome}`, {
                  name: round.answeredBy ?? t("approvals.someone"),
                })
              : t("approvals.open")}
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
