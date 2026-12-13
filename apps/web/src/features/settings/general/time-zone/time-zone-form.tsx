import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { allZones, browserZone } from "@/shared/lib/time/time-zones";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormField } from "@/shared/ui/form-field";
import { toast } from "@/shared/ui/sonner";
import { timeZoneApi, timeZoneQuery } from "./time-zone-api";

/** Picks another zone, says what moves with it, then saves. */
export function TimeZoneForm({ saved }: { saved: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState(saved);
  const [confirming, setConfirming] = useState(false);
  const options = useMemo(() => allZones().map((zone) => ({ value: zone, label: zone })), []);
  const here = browserZone();
  const save = useMutation({
    mutationFn: timeZoneApi.chooseTimeZone,
    onSuccess: (next) => {
      toast.success(t("settings.timeZone.saved", { zone: isolate(next.timeZone) }));
      setConfirming(false);
      queryClient.setQueryData(timeZoneQuery.queryKey, next);
      void queryClient.invalidateQueries();
    },
  });

  return (
    <div className="grid gap-3">
      <FormField label={t("settings.timeZone.change")}>
        {({ id }) => (
          <Combobox
            id={id}
            label={t("settings.timeZone.change")}
            placeholder={picked}
            searchPlaceholder={t("settings.timeZone.search")}
            emptyText={t("settings.timeZone.none")}
            options={options}
            onSelect={(option) => setPicked(option.value)}
            className="text-ink"
          />
        )}
      </FormField>
      <div className="flex flex-wrap gap-2">
        <Button disabled={picked === saved} onClick={() => setConfirming(true)}>
          {t("settings.timeZone.save")}
        </Button>
        {here !== picked && (
          <Button variant="secondary" onClick={() => setPicked(here)}>
            {t("settings.timeZone.useHere", { zone: isolate(here) })}
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={(open) => {
          if (!open) save.reset();
          setConfirming(open);
        }}
        title={t("settings.timeZone.confirmTitle", { zone: isolate(picked) })}
        description={t("settings.timeZone.confirmBody")}
        confirmLabel={t("settings.timeZone.save")}
        cancelLabel={t("shared.cancel")}
        variant="primary"
        pending={save.isPending}
        onConfirm={() => save.mutate(picked)}
      >
        {save.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(save.error, t, { 400: "settings.timeZone.unknown" })}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
