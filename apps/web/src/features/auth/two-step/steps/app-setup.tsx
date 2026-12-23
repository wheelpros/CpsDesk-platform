import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { twoStepApi } from "../two-step-api";

/** Adding the account to an authenticator app, up to the code it then shows. */
export function AppSetup({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const app = useQuery({
    queryKey: ["two-step", "app"],
    queryFn: twoStepApi.app,
    retry: false,
    // The key belongs to this visit only.
    gcTime: 0,
    staleTime: Infinity,
  });
  if (app.isError) return <LoadFailure error={app.error} />;
  return (
    <ol className="grid list-decimal gap-5 ps-5 text-sm leading-normal marker:font-bold">
      <li>{t("twoStep.installApp")}</li>
      <li>
        {t("twoStep.scan")}
        <div className="mt-3 flex justify-center">
          {app.data ? (
            <QRCodeSVG
              value={app.data.uri}
              title={t("twoStep.qrLabel")}
              size={184}
              marginSize={4}
              className="rounded-control"
            />
          ) : (
            <Skeleton className="size-46 rounded-control" />
          )}
        </div>
        <p className="mt-3 text-xs text-ink-muted">{t("twoStep.cantScan")}</p>
        {app.data && (
          <p className="mt-1 text-start font-bold break-all">
            <span dir="ltr">{inGroups(app.data.key)}</span>
          </p>
        )}
      </li>
      <li>
        <span className="mb-3 block">{t("twoStep.enterAppCode")}</span>
        {children}
      </li>
    </ol>
  );
}

/** Easier to type from another screen; apps ignore the spaces. */
const inGroups = (key: string) => key.match(/.{1,4}/g)!.join(" ");
