import { CATEGORIES_FOR, type NotificationPreferences } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { toast } from "@/shared/ui/sonner";
import { SwitchRow } from "@/shared/ui/switch-row";
import { notificationsApi } from "../notifications-api";
import { notificationPreferencesQuery } from "../notifications-queries";
import { ChannelTable } from "./channel-table";
import { PushBanner } from "./push-banner";

interface PreferencesFormProps {
  saved: NotificationPreferences;
  onDone: () => void;
}

/** The choices as the person edits them, saved together. */
function PreferencesForm({ saved, onDone }: PreferencesFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const side = useSignedInUser().kind;
  const [draft, setDraft] = useState(saved);
  const rows = draft.categories.filter((row) => CATEGORIES_FOR[side].includes(row.category));
  const save = useMutation({
    mutationFn: () => notificationsApi.savePreferences(draft),
    onSuccess: (next) => {
      queryClient.setQueryData(notificationPreferencesQuery.queryKey, next);
      toast.success(t("notifications.preferences.saved"));
      onDone();
    },
    onError: () => toast.error(t("notifications.actions.failed")),
  });
  return (
    <>
      <PushBanner />
      <ChannelTable
        rows={rows}
        onChange={(row) =>
          setDraft((current) => ({
            ...current,
            categories: current.categories.map((each) =>
              each.category === row.category ? row : each,
            ),
          }))
        }
      />
      <SwitchRow
        label={t("notifications.preferences.sound")}
        hint={t("notifications.preferences.soundHint")}
        checked={draft.sound}
        onChange={(sound) => setDraft((current) => ({ ...current, sound }))}
      />
      <DialogFooter>
        <Button variant="secondary" onClick={onDone}>
          {t("notifications.preferences.cancel")}
        </Button>
        <Button disabled={save.isPending} onClick={() => save.mutate()}>
          {t("notifications.preferences.save")}
        </Button>
      </DialogFooter>
    </>
  );
}

interface PreferencesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** How the person hears about each category beyond the portal, and the arrival sound. */
export function PreferencesDialog({ open, onOpenChange }: PreferencesDialogProps) {
  const { t } = useTranslation();
  const preferences = useQuery({ ...notificationPreferencesQuery, enabled: open });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("shared.close")} className="max-w-140">
        <DialogHeader>
          <DialogTitle>{t("notifications.preferences.title")}</DialogTitle>
          <DialogDescription>{t("notifications.preferences.subtitle")}</DialogDescription>
        </DialogHeader>
        {preferences.data ? (
          <PreferencesForm saved={preferences.data} onDone={() => onOpenChange(false)} />
        ) : preferences.isError ? (
          <p role="alert" className="text-ink-muted">
            {t("errors.loadFailed")}
          </p>
        ) : (
          <LoadingRows rows={4} />
        )}
      </DialogContent>
    </Dialog>
  );
}
