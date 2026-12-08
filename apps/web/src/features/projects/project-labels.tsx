import type { PhaseVisibility, ProjectBucket, ProjectStatus } from "@cpsdesk/contracts";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";

const BUCKET_VARIANT = { active: "warn", completed: "success", upcoming: "neutral" } as const;
const STATUS_VARIANT = {
  planning: "neutral",
  active: "warn",
  review: "warn",
  completed: "success",
} as const;

export function BucketBadge({ bucket, className }: { bucket: ProjectBucket; className?: string }) {
  const { t } = useTranslation();
  return (
    <Badge variant={BUCKET_VARIANT[bucket]} className={className}>
      {t(`projects.bucket.${bucket}`)}
    </Badge>
  );
}

export function StatusPill({ status }: { status: ProjectStatus }) {
  const { t } = useTranslation();
  return <Badge variant={STATUS_VARIANT[status]}>{t(`projects.status.${status}`)}</Badge>;
}

/** Active or Completed, for a phase. */
export function DoneBadge({ done }: { done: boolean }) {
  const { t } = useTranslation();
  return (
    <Badge variant={done ? "success" : "warn"}>
      {t(done ? "projects.phase.completed" : "projects.phase.active")}
    </Badge>
  );
}

/** Draft or Scheduled on a staff card: what the client can't see yet. Nothing once live. */
export function VisibilityTag({ visibility }: { visibility: PhaseVisibility }) {
  const { t } = useTranslation();
  if (visibility === "published") return null;
  return (
    <Badge variant={visibility === "draft" ? "neutral" : "warn"} size="sm">
      {t(`projects.visibility.${visibility}`)}
    </Badge>
  );
}

/** "2 Jan 2026 → 30 Mar 2026"; the arrow points along the reading direction. */
export function Timeline({ start, end }: { start: string; end: string }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 tabular-nums">
      <span>{formatDate(start)}</span>
      <ArrowRight
        className="size-3.5 text-ink-faint rtl:rotate-180"
        aria-label={t("projects.timelineTo")}
      />
      <span>{formatDate(end)}</span>
    </span>
  );
}

const VISIBILITY_VARIANT = { draft: "neutral", scheduled: "warn", published: "success" } as const;

/** Draft, Scheduled or Published: where the phase stands for the client. */
export function VisibilityBadge({ visibility }: { visibility: PhaseVisibility }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VISIBILITY_VARIANT[visibility]}>{t(`projects.visibility.${visibility}`)}</Badge>
  );
}
