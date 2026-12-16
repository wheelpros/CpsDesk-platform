import { useMutation } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MyTeam } from "@cpsdesk/contracts";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Badge } from "@/shared/ui/badge";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { companyApi } from "../company-api";
import { RowAction } from "./row-action";
import { TeamRow } from "./team-row";

type Person = MyTeam["people"][number];

interface PeopleListProps {
  people: Person[];
  onChange: (team: MyTeam) => void;
}

/** Everyone who has joined. The owner can remove anyone but themself. */
export function PeopleList({ people, onChange }: PeopleListProps) {
  const { t } = useTranslation();
  const [leaving, setLeaving] = useState<Person | null>(null);
  const remove = useMutation({
    mutationFn: (person: Person) => companyApi.removeTeammate(person.id),
    onSuccess: (next, person) => {
      onChange(next);
      toast.warning(t("clientProfile.people.removed", { name: isolate(person.name) }));
      setLeaving(null);
    },
  });

  return (
    <>
      <ul>
        {people.map((person) => (
          <TeamRow
            key={person.id}
            initial={person.name}
            photoUrl={person.photoUrl}
            name={
              <>
                <bdi>{person.name}</bdi>
                {person.isOwner && <Badge size="sm">{t("clientProfile.people.owner")}</Badge>}
                {person.isYou && <Badge size="sm">{t("companySettings.team.you")}</Badge>}
              </>
            }
            detail={
              <>
                {person.jobTitle && (
                  <>
                    <bdi className="text-ink">{person.jobTitle}</bdi>
                    {" · "}
                  </>
                )}
                <span dir="ltr">{person.email}</span>
              </>
            }
            actions={
              !person.isOwner && (
                <RowAction
                  isDanger
                  label={t("clientProfile.people.removeNamed", { name: person.name })}
                  icon={<Trash2 aria-hidden />}
                  onClick={() => setLeaving(person)}
                />
              )
            }
          />
        ))}
      </ul>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => {
          if (open) return;
          setLeaving(null);
          remove.reset();
        }}
        title={t("clientProfile.people.removeTitle")}
        description={t("clientProfile.people.removeBody", { name: isolate(leaving?.name ?? "") })}
        confirmLabel={t("clientProfile.people.remove")}
        cancelLabel={t("shared.cancel")}
        pending={remove.isPending}
        onConfirm={() => leaving && remove.mutate(leaving)}
      >
        {remove.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(remove.error, t)}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
