import { Navigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { SignedInUserContext } from "./signed-in-user";
import { useCurrentUser } from "./use-session";

/** Renders its children for a signed-in person, and sends everyone else to sign in first. */
export function RequireSignIn({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { user, isError } = useCurrentUser();
  if (isError)
    return (
      <p role="alert" className="p-6 text-danger">
        {t("errors.loadFailed")}
      </p>
    );
  if (user === undefined) return <p className="p-6 text-ink-muted">{t("loading")}</p>;
  if (user === null) {
    const here = window.location.pathname + window.location.search;
    return (
      <Navigate to="/sign-in" search={{ redirect: here === "/" ? undefined : here }} replace />
    );
  }
  return <SignedInUserContext.Provider value={user}>{children}</SignedInUserContext.Provider>;
}
