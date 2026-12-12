import type { Post } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FactTile } from "@/shared/ui/fact-tile";
import { useFormatDate } from "@/shared/lib/time/dates";
import { ApprovalBadge, StageBadge } from "../../content-labels";

/** The few things to know at a glance, as tiles across the top: two by two on a phone. */
export function FactsStrip({ post }: { post: Post }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
      <FactTile label={t("content.details.facts.status")}>
        <StageBadge stage={post.stage} />
      </FactTile>
      <FactTile label={t("content.details.facts.approval")}>
        {post.approval ? (
          <ApprovalBadge approval={post.approval} />
        ) : (
          t("content.details.facts.notAsked")
        )}
      </FactTile>
      <FactTile label={t("content.details.facts.publish")}>
        {post.date ? (
          <span className="tabular-nums">
            {formatDate(post.date)}
            {post.time && (
              <>
                {" · "}
                <span dir="ltr">{post.time}</span>
              </>
            )}
          </span>
        ) : (
          t("content.card.noDate")
        )}
      </FactTile>
      {post.view === "staff" ? (
        <FactTile label={t("content.form.dueDate")}>
          {post.dueDate ? formatDate(post.dueDate) : "—"}
        </FactTile>
      ) : (
        <FactTile label={t("content.form.type")}>{t(`content.type.${post.type}`)}</FactTile>
      )}
    </dl>
  );
}
