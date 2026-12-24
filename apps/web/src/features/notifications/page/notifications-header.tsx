import { Megaphone, Settings2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ComposeDialog } from "@/features/announcements/compose/compose-dialog";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { HEADER_TABS } from "@/shared/ui/header-tabs";
import { PageHeader } from "@/shared/ui/page-header";
import { TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { PreferencesDialog } from "../preferences/preferences-dialog";

interface NotificationsHeaderProps {
  unread: number;
  /** Whether they send announcements, and so get the Sent tab and New announcement. */
  announces: boolean;
}

/** Title, the tabs, Preferences and, for those who may, New announcement. */
export function NotificationsHeader({ unread, announces }: NotificationsHeaderProps) {
  const { t } = useTranslation();
  const [preferences, setPreferences] = useState(false);
  const [composing, setComposing] = useState(false);
  return (
    <>
      <PageHeader
        title={t("notifications.title")}
        description={t("notifications.subtitle")}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 tablet:w-auto">
            <TabsList aria-label={t("notifications.tabs.label")} className={HEADER_TABS}>
              <TabsTrigger value="all">{t("notifications.tabs.all")}</TabsTrigger>
              <TabsTrigger value="unread">
                {t("notifications.tabs.unread")}
                {unread > 0 && (
                  <Badge variant="count" size="sm" className="tabular-nums">
                    {unread}
                  </Badge>
                )}
              </TabsTrigger>
              {announces && <TabsTrigger value="sent">{t("notifications.tabs.sent")}</TabsTrigger>}
            </TabsList>
            <Button
              variant="secondary"
              className="w-full tablet:w-auto"
              onClick={() => setPreferences(true)}
            >
              <Settings2 aria-hidden />
              {t("notifications.preferences.open")}
            </Button>
            {announces && (
              <Button className="w-full tablet:w-auto" onClick={() => setComposing(true)}>
                <Megaphone aria-hidden />
                {t("announcements.new")}
              </Button>
            )}
          </div>
        }
      />
      <PreferencesDialog open={preferences} onOpenChange={setPreferences} />
      {announces && <ComposeDialog open={composing} onOpenChange={setComposing} />}
    </>
  );
}
