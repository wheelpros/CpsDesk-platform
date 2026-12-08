import type { Message } from "@cpsdesk/contracts";
import { ChevronDown, Pencil, Reply, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export interface MessageActions {
  onReply?: (message: Message) => void;
  onEdit: (message: Message) => void;
  onDelete: (message: Message) => void;
}

/** Still inside the sender's five minutes; checked as the menu opens. */
const isChangeable = (message: Message) =>
  message.changeableUntil !== null && Date.parse(message.changeableUntil) > Date.now();

/** A message's actions: reply where the chat takes replies, edit and delete while young. */
export function MessageMenu({
  message,
  onReply,
  onEdit,
  onDelete,
}: MessageActions & { message: Message }) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("messages.actions")}
        className={cn(
          "absolute top-1 end-1 grid size-6 place-items-center rounded-md bg-inherit text-ink-muted outline-none",
          "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-focus/30 data-[state=open]:opacity-100 pointer-coarse:opacity-100",
        )}
      >
        <ChevronDown className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {onReply && (
          <DropdownMenuItem onSelect={() => onReply(message)}>
            <Reply className="rtl:-scale-x-100" aria-hidden />
            {t("messages.reply")}
          </DropdownMenuItem>
        )}
        {isChangeable(message) && (
          <>
            <DropdownMenuItem onSelect={() => onEdit(message)}>
              <Pencil aria-hidden />
              {t("messages.edit")}
            </DropdownMenuItem>
            <DropdownMenuItem variant="danger" onSelect={() => onDelete(message)}>
              <Trash2 aria-hidden />
              {t("messages.delete")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
