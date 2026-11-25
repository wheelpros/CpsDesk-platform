import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { availabilityQuery } from "../meetings-queries";
import { AvailabilityForm } from "./availability-form";

/** When clients and guests can book this staff member: weekly hours, rules and days off. */
export function AvailabilityDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const availability = useQuery({ ...availabilityQuery, enabled: open });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t("shared.close")}
        className="max-h-[90dvh] overflow-y-auto tablet:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>{t("meetings.availabilityForm.title")}</DialogTitle>
          <DialogDescription>{t("meetings.availabilityForm.description")}</DialogDescription>
        </DialogHeader>
        {availability.isError ? (
          <LoadFailure error={availability.error} />
        ) : availability.data ? (
          <AvailabilityForm saved={availability.data} onDone={() => onOpenChange(false)} />
        ) : (
          <Skeleton className="h-80" />
        )}
      </DialogContent>
    </Dialog>
  );
}
