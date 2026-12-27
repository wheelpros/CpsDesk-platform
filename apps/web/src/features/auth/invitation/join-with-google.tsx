import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { authApi } from "../auth-api";
import { GoogleMark } from "../google/google-mark";
import { GoogleOption } from "../google/google-option";
import { FormStatus } from "../layout/auth-layout";
import { saveFailureKey } from "./invitation-problem";
import { keptInvitation } from "./kept-invitation";

/** Joins without a password. The API only lets the invited email's Google account finish. */
export function JoinWithGoogle({ token }: { token: string }) {
  const { t } = useTranslation();
  const start = useMutation({
    mutationFn: () => authApi.startInvitedGoogle(token),
    onSuccess: ({ url }) => {
      keptInvitation.keep(token);
      window.location.assign(url);
    },
  });
  return (
    <GoogleOption>
      <Button
        variant="secondary"
        size="lg"
        className="w-full font-bold"
        aria-busy={start.isPending}
        onClick={() => !start.isPending && start.mutate()}
      >
        <GoogleMark />
        {t("auth.continueWithGoogle")}
      </Button>
      {start.isError && <FormStatus kind="error">{t(saveFailureKey(start.error))}</FormStatus>}
    </GoogleOption>
  );
}
