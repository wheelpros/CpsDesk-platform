import type { MyTwoStep } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { manageTwoStepApi, myTwoStepQuery } from "@/features/auth/two-step/two-step-api";
import { useSignedInUser } from "@/features/auth/use-session";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { SettingGroup } from "@/shared/ui/settings/setting-group";
import { ConfirmCodeDialog } from "./confirm-code-dialog";
import { RenewCodesDialog } from "./renew-codes-dialog";

/** The person's own two-step sign-in. Not shown where it is off. */
export function TwoStepGroup() {
  const { t } = useTranslation();
  const twoStep = useQuery(myTwoStepQuery(useSignedInUser().id));
  if (twoStep.data === null) return null;
  return (
    <SettingGroup title={t("twoStep.title")} hint={t("twoStep.profile.hint")}>
      {twoStep.isPending && <LoadingRows />}
      {twoStep.isError && <LoadFailure error={twoStep.error} />}
      {twoStep.data && <Details twoStep={twoStep.data} />}
    </SettingGroup>
  );
}

function Details({ twoStep: { method, setUpAt, recoveryCodesLeft } }: { twoStep: MyTwoStep }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const navigate = useNavigate();
  const [open, setOpen] = useState<"replace" | "renew" | null>(null);
  if (!method || !setUpAt)
    return <p className="text-sm text-ink-muted">{t("twoStep.profile.notYet")}</p>;

  const close = () => setOpen(null);
  // A full load, because the shell sends anyone still inside it away from pages it doesn't know.
  const goToSetUp = () =>
    void navigate({ to: "/two-step", search: { redirect: "/profile" }, reloadDocument: true });
  return (
    <div className="grid gap-5">
      <div>
        <p className="font-bold">{t(`twoStep.profile.${method}`)}</p>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          {t("twoStep.profile.since", { date: formatDate(setUpAt) })}
        </p>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          {t("twoStep.profile.codesLeft", { count: recoveryCodesLeft })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setOpen("replace")}>
          {t("twoStep.profile.replace")}
        </Button>
        <Button variant="secondary" onClick={() => setOpen("renew")}>
          {t("twoStep.profile.renew")}
        </Button>
      </div>
      {open === "replace" && (
        <ConfirmCodeDialog
          title={t("twoStep.profile.replace")}
          method={method}
          confirm={manageTwoStepApi.startReplacing}
          onConfirmed={goToSetUp}
          onClose={close}
        />
      )}
      {open === "renew" && <RenewCodesDialog method={method} onClose={close} />}
    </div>
  );
}
