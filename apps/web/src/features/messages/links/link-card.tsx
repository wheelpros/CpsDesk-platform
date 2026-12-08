import type { MessageLinkCard } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { cn } from "@/shared/lib/cn";
import { linkAddress } from "./link-address";
import { LINK_ICONS } from "./link-icons";

interface LinkCardProps {
  card: MessageLinkCard;
  /** Off where it is only shown, such as above the message box. */
  opens?: boolean;
  className?: string;
}

/** A portal item a message points at; one the reader can't open shows as locked, without its name. */
export function LinkCard({ card, opens = true, className }: LinkCardProps) {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const hidden = card.title === null;
  const address = opens && !hidden ? linkAddress(card, user.kind === "client") : null;
  const body = <LinkCardBody card={card} />;
  const frame = cn(
    "flex min-w-0 items-center gap-2.5 rounded-lg border border-line bg-surface p-2 text-start",
    className,
  );
  if (!address) {
    return (
      <span
        className={cn(frame, hidden && "text-ink-muted")}
        title={hidden ? t("messages.links.hidden") : undefined}
      >
        {body}
      </span>
    );
  }
  return (
    <Link {...address} className={cn(frame, "hover:bg-nav-hover")}>
      {body}
    </Link>
  );
}

function LinkCardBody({ card }: { card: MessageLinkCard }) {
  const { t } = useTranslation();
  const Icon = card.title === null ? Lock : LINK_ICONS[card.type];
  return (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-field text-ink-muted">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="grid min-w-0">
        <span className="text-[11px] text-ink-muted">{t(`messages.links.types.${card.type}`)}</span>
        <span className="truncate font-bold">
          {card.title === null ? t("messages.links.hidden") : <bdi>{card.title}</bdi>}
        </span>
      </span>
    </>
  );
}
