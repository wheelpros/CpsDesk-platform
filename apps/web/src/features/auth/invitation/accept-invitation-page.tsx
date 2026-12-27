import { useQuery } from "@tanstack/react-query";
import { Link, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { authApi } from "@/features/auth/auth-api";
import { isolate } from "@/shared/lib/bidi";
import { FormStatus, switchLinkClass } from "../layout/auth-layout";
import { WelcomeLayout } from "../layout/welcome-layout";
import { useAcceptInvitation } from "../use-session";
import { useLinkToken } from "../use-link-token";
import { AcceptForm } from "./accept-form";
import { InvitationNotice } from "./invitation-notice";
import { INCOMPLETE_LINK, invitationProblem } from "./invitation-problem";
import { JoinWithGoogle } from "./join-with-google";
import { keptInvitation } from "./kept-invitation";

/** The original portal's "Join your team" page, for staff and clients alike. */
export function AcceptInvitationPage() {
  const { error } = useSearch({ from: "/accept-invitation" });
  const cameFromGoogle = error === "google";
  const linkToken = useLinkToken();
  const token = linkToken ?? (cameFromGoogle ? keptInvitation.read() : null);
  if (!token)
    return (
      <InvitationLayout>
        <InvitationNotice problem={INCOMPLETE_LINK} />
      </InvitationLayout>
    );
  return <Invited token={token} googleRefused={cameFromGoogle} />;
}

function Invited({ token, googleRefused }: { token: string; googleRefused: boolean }) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  const accept = useAcceptInvitation();
  const invitation = useQuery({
    queryKey: ["invitation", token],
    queryFn: () => authApi.checkInvitation(token),
    retry: false,
    staleTime: Infinity,
  });

  if (invitation.isPending)
    return <InvitationLayout lede={<p role="status">{t("auth.checkingInvitation")}</p>} />;
  if (invitation.isError)
    return (
      <InvitationLayout>
        <InvitationNotice
          problem={invitationProblem(invitation.error)}
          isRetrying={invitation.isFetching}
          onRetry={() => void invitation.refetch()}
        />
      </InvitationLayout>
    );

  // Used or expired since the page opened: the form can no longer succeed.
  const lost = accept.error && invitationProblem(accept.error);
  if (lost && !lost.canRetry)
    return (
      <InvitationLayout>
        <InvitationNotice problem={lost} />
      </InvitationLayout>
    );

  const { invitedBy, email } = invitation.data;
  return (
    <InvitationLayout
      lede={
        invitedBy
          ? t("auth.invitedBy", { person: invitedBy, agency: agencyName })
          : t("auth.invited", { agency: agencyName })
      }
      footer={
        <>
          {t("auth.haveAccount")}{" "}
          <Link to="/sign-in" className={switchLinkClass}>
            {t("auth.logIn")}
          </Link>
        </>
      }
    >
      {googleRefused && (
        <div className="mb-6">
          <FormStatus kind="error">
            {t("auth.invitationGoogleRefused", { email: isolate(email) })}
          </FormStatus>
        </div>
      )}
      <AcceptForm token={token} invitation={invitation.data} accept={accept} />
      <JoinWithGoogle token={token} />
    </InvitationLayout>
  );
}

interface InvitationLayoutProps {
  lede?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}

function InvitationLayout(props: InvitationLayoutProps) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  return (
    <WelcomeLayout
      title={t("auth.joinTitle", { agency: agencyName })}
      titleIncludesAgency
      {...props}
    />
  );
}
