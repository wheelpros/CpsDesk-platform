import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, initialOf } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import type { Choice } from "./choices";

interface PersonRowsProps {
  people: readonly Choice[];
  onRemove: (id: string) => void;
}

/** Chosen people, each with a button that takes them off. */
export function PersonRows({ people, onRemove }: PersonRowsProps) {
  const { t } = useTranslation();
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
      {people.map((person) => (
        <li key={person.id} className="flex items-center gap-3 px-3.5 py-2.5">
          <Avatar>
            <AvatarFallback aria-hidden>{initialOf(person.name)}</AvatarFallback>
          </Avatar>
          <span className="grid min-w-0 flex-1">
            <bdi className="truncate text-[13px] font-bold">{person.name}</bdi>
            {person.role && (
              <span className="text-xs text-ink-muted">{t(`roles.${person.role}`)}</span>
            )}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("reports.form.removePerson", { name: person.name })}
            onClick={() => onRemove(person.id)}
          >
            <X aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
}
