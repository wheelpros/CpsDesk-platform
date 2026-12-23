import type { ClientPerson } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ResetTwoStepDialog } from "@/features/auth/two-step/reset-two-step-dialog";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { CLIENTS } from "../../clients-queries";
import { DetailField } from "../../detail-field";

/** Pending teammates only have an email. Their placeholder username isn't a full name. */
export function StakeholderProfile({ person }: { person: ClientPerson }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const [isResetting, setIsResetting] = useState(false);
  const active = person.status === "active";
  const hasName = active || person.isOwner;
  const title = hasName ? person.name : person.email;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="soft"
          size="sm"
          aria-label={t("clientProfile.people.viewNamed", { name: isolate(title) })}
        >
          {t("clientProfile.people.view")}
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={t("shared.close")}>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size="md">
            {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
            <AvatarFallback>{initialOf(title)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <DialogTitle className="wrap-anywhere">
              {hasName ? <bdi>{title}</bdi> : t("clientProfile.people.invited")}
            </DialogTitle>
            <DialogDescription>
              {t(person.isOwner ? "clientProfile.people.owner" : "clientProfile.people.teammate")}
            </DialogDescription>
          </div>
        </div>
        <dl className="grid min-w-0 gap-4 border-t border-line pt-4 text-sm tablet:grid-cols-2">
          <DetailField label={t("clientProfile.details.email")} wide>
            <a href={`mailto:${person.email}`} className="break-all text-ink underline">
              <span dir="ltr">{person.email}</span>
            </a>
          </DetailField>
          <DetailField label={t("clientProfile.people.jobTitle")} wide>
            {person.jobTitle && <bdi>{person.jobTitle}</bdi>}
          </DetailField>
          <DetailField label={t("clients.columns.status")}>
            <Badge variant={active ? "success" : "warn"} size="sm">
              {active
                ? t("clientProfile.people.active")
                : t(
                    person.status === "invited"
                      ? "clients.status.pending"
                      : "clientProfile.people.expired",
                  )}
            </Badge>
          </DetailField>
          {active && (
            <DetailField label={t("clientProfile.people.dateJoined")}>
              {formatDate(person.joinedAt)}
            </DetailField>
          )}
        </dl>
        {person.canResetTwoStep && (
          <DialogFooter>
            <Button variant="secondary" onClick={() => setIsResetting(true)}>
              {t("twoStep.reset.action")}
            </Button>
          </DialogFooter>
        )}
        {isResetting && (
          <ResetTwoStepDialog
            person={person}
            refreshes={CLIENTS}
            onClose={() => setIsResetting(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
