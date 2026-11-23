import type { TeamPerson } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { STATUS_RING } from "../status-tone";

const SHOWN = 5;

/**
 * Who is on a phase: their photos overlapping, each ringed in the colour of
 * their own status and naming it on hover. One person also shows their name.
 */
export function PeopleStack({ people }: { people: readonly TeamPerson[] }) {
  const { t } = useTranslation();
  if (!people.length) return <span className="text-ink-muted">{t("dashboard.nobody")}</span>;
  const shown = people.slice(0, SHOWN);
  const more = people.length - shown.length;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="flex shrink-0 items-center">
        {shown.map((person, index) => {
          const label = t("dashboard.personStatus", {
            name: isolate(person.name),
            status: t(`dashboard.status.${person.status}`),
          });
          return (
            <Tooltip key={person.userId}>
              <TooltipTrigger asChild>
                <span
                  role="img"
                  aria-label={label}
                  className={cn(
                    "rounded-full border-2 border-surface ring-2",
                    STATUS_RING[person.status],
                    index > 0 && "-ms-1.5",
                  )}
                >
                  <Avatar className="size-7 text-[11px]">
                    {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
                    <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
                  </Avatar>
                </span>
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          );
        })}
        {more > 0 && (
          <span className="ms-1.5 text-xs font-bold text-ink-muted tabular-nums">
            {t("dashboard.morePeople", { count: more })}
          </span>
        )}
      </span>
      {people.length === 1 && (
        <span className="truncate">
          <bdi>{people[0]!.name}</bdi>
        </span>
      )}
    </span>
  );
}
