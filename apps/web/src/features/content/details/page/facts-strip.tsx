import type { Post } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { ApprovalBadge, StageBadge } from "../../content-labels";

/** The few things to know at a glance, as tiles across the top: two by two on a phone. */
export function FactsStrip({ post }: { post: Post }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
      <Tile label={t("content.details.facts.status")}>
        <StageBadge stage={post.stage} />
      </Tile>
      <Tile label={t("content.details.facts.approval")}>
        {post.approval ? (
          <ApprovalBadge approval={post.approval} />
        ) : (
          t("content.details.facts.notAsked")
        )}
      </Tile>
      <Tile label={t("content.details.facts.publish")}>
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
      </Tile>
      {post.view === "staff" ? (
        <Tile label={t("content.form.dueDate")}>
          {post.dueDate ? formatDate(post.dueDate) : "—"}
        </Tile>
      ) : (
        <Tile label={t("content.form.type")}>{t(`content.type.${post.type}`)}</Tile>
      )}
    </dl>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5 rounded-panel bg-surface px-4 py-3 shadow-card dark:border dark:border-line dark:shadow-none">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-[14px] font-bold">{children}</dd>
    </div>
  );
}
