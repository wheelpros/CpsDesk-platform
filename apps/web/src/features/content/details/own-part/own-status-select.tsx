import {
  canSetContentStatus,
  CONTENT_WORK_STATUSES,
  type ContentWorkStatus,
  type EstimatedPart,
} from "@cpsdesk/contracts";
import type { QueryKey } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useOwnStatus } from "@/shared/estimates/use-own-status";
import { ProgressSelect } from "@/shared/team/progress-select";
import { contentApi } from "../../content-api";
import { useRefreshContent } from "./use-refresh-content";

interface OwnStatusSelectProps {
  postId: string;
  part: EstimatedPart & { status: ContentWorkStatus };
  wide?: boolean;
  /** Other lists showing this status, such as the dashboard's, to refresh after a save. */
  alsoRefresh?: QueryKey;
}

/** The viewer's own progress. Saves the moment it changes. */
export function OwnStatusSelect({ postId, part, wide, alsoRefresh }: OwnStatusSelectProps) {
  const { t } = useTranslation();
  const own = useOwnStatus({
    part,
    save: (status, minutes) => contentApi.setMyStatus(postId, status, minutes),
    refresh: useRefreshContent(alsoRefresh),
    savedMessage: t("content.work.saved"),
  });
  return (
    <>
      <ProgressSelect
        value={own.status}
        onChange={own.setStatus}
        options={CONTENT_WORK_STATUSES.filter((next) => canSetContentStatus(part, next))}
        triggerRef={own.trigger}
        label={t("content.work.mine")}
        wide={wide}
        disabled={own.pending}
      />
      {own.dialog}
    </>
  );
}
