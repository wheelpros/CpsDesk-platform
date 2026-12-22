import type { StaffPost } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { DetailFact, DetailPanel } from "@/shared/ui/detail-panel";
import { AudienceTag } from "@/shared/ui/form-steps/audience-tag";
import { formatEstimate, summarizeEstimates } from "../own-part/estimate-duration";

/** What the team needs to know to do the post. Never shown to the client. */
export function PostBrief({ post }: { post: StaffPost }) {
  const { t, i18n } = useTranslation();
  const estimates = summarizeEstimates(post.teammates);
  return (
    <DetailPanel
      id="post-brief"
      title={t("content.details.brief")}
      aside={<AudienceTag kind="team" label={t("content.steps.team.audience")} />}
    >
      <div className="grid gap-4 text-[13px]">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <DetailFact label={t("content.form.priority")}>
            {t(`content.priority.${post.priority}`)}
          </DetailFact>
          <DetailFact label={t("content.details.author")}>
            {post.author ? <bdi>{post.author}</bdi> : "—"}
          </DetailFact>
          {estimates.hasEstimates && (
            <DetailFact label={t("content.form.estimateTotal")}>
              <span className="block font-semibold tabular-nums">
                {estimates.total > 0
                  ? formatEstimate(estimates.total, i18n.language)
                  : t("content.form.estimatePending")}
              </span>
            </DetailFact>
          )}
        </dl>
        <div className="grid gap-1">
          <span className="text-xs text-ink-muted">{t("content.form.notes")}</span>
          <p className="whitespace-pre-line">
            {post.notes ? <bdi>{post.notes}</bdi> : t("content.details.noNotes")}
          </p>
        </div>
      </div>
    </DetailPanel>
  );
}
