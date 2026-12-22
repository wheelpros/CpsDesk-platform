import { calledOffOf, type Meeting, type MeetingAction } from "@cpsdesk/contracts";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ListPager } from "@/shared/ui/list-pager";
import { MeetingBadge } from "./meeting-badge";
import { counterpartOf } from "./meeting-labels";
import { whenOf } from "../meeting-time";
import type { MeetingSide } from "../meetings-api";

const PAGE_SIZE = 10;

interface MeetingListProps {
  meetings: readonly Meeting[];
  side: MeetingSide;
  empty: string;
  onOpen: (meeting: Meeting) => void;
  onAction: (action: MeetingAction, meeting: Meeting) => void;
}

/** Meetings in time order, ten a page; each opens its details, and its menu holds what the reader may do. */
export function MeetingList({ meetings, side, empty, onOpen, onAction }: MeetingListProps) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(meetings.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = meetings.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  if (meetings.length === 0) {
    return <p className="px-4 py-8 text-center text-[13px] text-ink-muted tablet:px-6">{empty}</p>;
  }
  return (
    <div className="grid gap-3">
      <ul className="grid gap-2">
        {shown.map((meeting) => (
          <MeetingRow
            key={meeting.id}
            meeting={meeting}
            side={side}
            onOpen={onOpen}
            onAction={onAction}
          />
        ))}
      </ul>
      {meetings.length > PAGE_SIZE && (
        <ListPager
          page={current}
          pageSize={PAGE_SIZE}
          total={meetings.length}
          onPage={setPage}
          label={t("meetings.pager")}
        />
      )}
    </div>
  );
}

function MeetingRow({
  meeting,
  side,
  onOpen,
  onAction,
}: {
  meeting: Meeting;
  side: MeetingSide;
  onOpen: (meeting: Meeting) => void;
  onAction: (action: MeetingAction, meeting: Meeting) => void;
}) {
  const { t, i18n } = useTranslation();
  const counterpart = counterpartOf(meeting, side);
  const reason = calledOffOf(meeting)?.reason;
  return (
    <li className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3">
      <button
        type="button"
        onClick={() => onOpen(meeting)}
        className="grid min-w-0 flex-1 gap-1 text-start outline-none focus-visible:ring-3 focus-visible:ring-brand/30 rounded-lg"
      >
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate font-bold">
            <bdi>{meeting.topic}</bdi>
          </span>
          <MeetingBadge meeting={meeting} side={side} />
        </span>
        <span className="truncate text-xs text-ink-muted">
          {whenOf(meeting.startsAt, meeting.endsAt, dateLocaleOf(i18n.language))}
          {counterpart && (
            <>
              {" · "}
              <bdi>{counterpart}</bdi>
            </>
          )}
        </span>
        {reason && (
          <span className="line-clamp-2 text-xs text-ink">
            <span className="font-bold">{t("meetings.reason")}: </span>
            <bdi>{reason}</bdi>
          </span>
        )}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("meetings.actions.more", { topic: meeting.topic })}
          >
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onOpen(meeting)}>
            {t("meetings.actions.details")}
          </DropdownMenuItem>
          {meeting.actions.length > 0 && <DropdownMenuSeparator />}
          {meeting.actions.map((action) => (
            <DropdownMenuItem key={action} onSelect={() => onAction(action, meeting)}>
              {t(`meetings.actions.${action}`)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
