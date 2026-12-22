import { safeRedirect, type CurrentUser, type TwoStepSetUp } from "@cpsdesk/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, useSearch } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { AuthLayout } from "../layout/auth-layout";
import { BackToSignIn } from "../layout/auth-links";
import { replaceSession } from "../session-cache";
import { isConsentRedirect } from "../sign-in/consent-redirect";
import { useCurrentUser } from "../use-session";
import { RecoveryCodes } from "./codes/recovery-codes";
import { SetupStep } from "./steps/setup-step";
import { twoStepApi } from "./two-step-api";
import { VerifyStep } from "./steps/verify-step";

/** Between the password (or Google, or an invitation) and the portal. */
export function TwoStepPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const target = safeRedirect(useSearch({ from: "/two-step" }).redirect);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>();
  const [isDone, setIsDone] = useState(false);
  const state = useQuery({
    queryKey: ["two-step", "state"],
    queryFn: twoStepApi.state,
    retry: false,
    gcTime: 0,
    // Finishing ends what this asks about, so it must not ask again.
    staleTime: Infinity,
    enabled: !recoveryCodes && !isDone,
  });

  const finish = (signedIn: CurrentUser) => {
    setIsDone(true);
    replaceSession(queryClient, signedIn);
  };
  const showCodes = (setUp: TwoStepSetUp) => {
    setRecoveryCodes(setUp.recoveryCodes);
    replaceSession(queryClient, setUp.user);
  };

  if (isDone) return <GoOn to={target} />;
  if (recoveryCodes)
    return (
      <AuthLayout title={t("twoStep.codesTitle")} lede={t("twoStep.codesLede")}>
        <RecoveryCodes codes={recoveryCodes} onSaved={() => setIsDone(true)} />
      </AuthLayout>
    );
  if (state.isError) {
    if (!hasRunOut(state.error))
      return (
        <Waiting>
          <LoadFailure error={state.error} />
        </Waiting>
      );
    // Finished in another tab, or never started: there is nothing left to do here.
    if (user) return <GoOn to={target} />;
    return (
      <AuthLayout title={t("twoStep.title")} lede={t("twoStep.ranOut")} footer={<BackToSignIn />} />
    );
  }
  if (!state.data)
    return (
      <Waiting>
        <LoadingRows />
      </Waiting>
    );
  if (state.data.step === "setup")
    return (
      <AuthLayout
        title={t("twoStep.setupTitle")}
        lede={t("twoStep.setupLede")}
        footer={!user && <BackToSignIn />}
      >
        <SetupStep state={state.data} onDone={showCodes} />
      </AuthLayout>
    );
  return (
    <AuthLayout
      title={t("twoStep.verifyTitle")}
      lede={<WhereToLook method={state.data.method!} email={state.data.email} />}
      footer={<BackToSignIn />}
    >
      <VerifyStep state={state.data} onDone={finish} />
    </AuthLayout>
  );
}

function WhereToLook({ method, email }: { method: "app" | "email"; email: string }) {
  const { t } = useTranslation();
  const agency = isolate(useAgencyName());
  if (method === "app") return t("twoStep.openApp", { agency });
  return (
    <Trans
      i18nKey="twoStep.emailed"
      values={{ email }}
      components={{ email: <span dir="ltr" className="font-bold break-all text-ink" /> }}
    />
  );
}

function Waiting({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <AuthLayout title={t("twoStep.title")} footer={<BackToSignIn />}>
      {children}
    </AuthLayout>
  );
}

const GoOn = ({ to }: { to: string }) => (
  <Navigate to={to} reloadDocument={isConsentRedirect(to)} replace />
);

const hasRunOut = (error: Error) =>
  error instanceof ApiRequestError && (error.status === 410 || error.status === 404);
