import type { LibraryFile } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Badge } from "@/shared/ui/badge";

interface AudienceBadgesProps {
  file: LibraryFile;
}

/** Who sees a file, in one line each; for a colleague's file, whose it is. */
export function AudienceBadges({ file }: AudienceBadgesProps) {
  const { t } = useTranslation();
  if (!file.mine) {
    return <OneLineBadge text={t("files.badge.from", { name: isolate(file.owner.name) })} />;
  }
  const { team, clients } = file;
  const isPrivate = team?.access === "none" && clients.length === 0;
  return (
    <>
      {isPrivate && <Badge>{t("files.badge.private")}</Badge>}
      {team?.access === "everyone" && (
        <Badge className="max-w-full">
          <span className="truncate">{t("files.badge.everyone")}</span>
        </Badge>
      )}
      {team?.access === "people" &&
        (team.people.length === 1 ? (
          <OneLineBadge text={t("files.badge.person", { name: isolate(team.people[0]!.name) })} />
        ) : (
          <Badge>{t("files.badge.people", { count: team.people.length })}</Badge>
        ))}
      {clients.length === 1 && (
        <OneLineBadge
          text={t("files.badge.client", { name: isolate(clients[0]!.name) })}
          variant="success"
        />
      )}
      {clients.length > 1 && (
        <Badge variant="success">{t("files.badge.clients", { count: clients.length })}</Badge>
      )}
    </>
  );
}

interface OneLineBadgeProps {
  text: string;
  variant?: "neutral" | "success";
}

function OneLineBadge({ text, variant = "neutral" }: OneLineBadgeProps) {
  return (
    <Badge variant={variant} className="max-w-full shrink">
      <span className="truncate">{text}</span>
    </Badge>
  );
}
