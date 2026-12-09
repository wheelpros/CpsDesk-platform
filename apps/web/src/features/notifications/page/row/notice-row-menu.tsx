import type { NotificationItem } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { Check, CircleDot, EllipsisVertical, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { NoticeLink } from "../notice-link";

interface NoticeRowMenuProps {
  item: NotificationItem;
  link: NoticeLink | null;
  onOpen: () => void;
  onToggle: () => void;
}

/** Open, and mark read or unread. */
export function NoticeRowMenu({ item, link, onOpen, onToggle }: NoticeRowMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={t("notifications.row.actions")}>
          <EllipsisVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {link && (
          <DropdownMenuItem asChild>
            <Link {...link} onClick={onOpen}>
              <ExternalLink aria-hidden />
              {t("notifications.row.open")}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onToggle}>
          {item.read ? <CircleDot aria-hidden /> : <Check aria-hidden />}
          {t(item.read ? "notifications.row.markUnread" : "notifications.row.markRead")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
