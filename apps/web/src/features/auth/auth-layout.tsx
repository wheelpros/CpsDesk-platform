import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/app/agency-context";
import { AgencyLogo } from "@/app/agency-logo";
import { LanguageSwitch } from "@/app/language-switch";
import { cn } from "@/shared/lib/cn";
import { AuthTabs } from "./auth-tabs";

interface AuthLayoutProps {
  title: string;
  lede?: ReactNode;
  children?: ReactNode;
  /** Links under a divider at the bottom of the card, such as "Back to sign in". */
  footer?: ReactNode;
}

/**
 * The card every signed-out page shares, as on the original portal: the
 * agency's logo, a heading and its lede, the form, and the copyright line.
 */
export function AuthLayout({ title, lede, children, footer }: AuthLayoutProps) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-canvas">
      <header className="flex justify-end p-4">
        <LanguageSwitch />
      </header>
      <main className="flex items-start justify-center px-4 pb-10 sm:items-center sm:pb-20">
        <div className="w-full max-w-105 rounded-card bg-surface p-6 shadow-card sm:p-8.5">
          <div className="mb-6.5 flex justify-center">
            <AgencyLogo />
          </div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {lede && <div className="mt-2 text-sm leading-normal text-ink-muted">{lede}</div>}
          {children && <div className="mt-6">{children}</div>}
          {footer && (
            <nav
              aria-label={t("auth.moreOptions")}
              className="mt-5.5 flex flex-wrap justify-between gap-3 border-t border-line pt-5 text-[13px] font-bold"
            >
              {footer}
            </nav>
          )}
          <p className="mt-6.5 text-center text-[11px] font-bold tracking-[0.4px] text-ink-muted uppercase">
            {t("auth.copyright", { year: new Date().getFullYear(), name: agencyName })}
          </p>
        </div>
      </main>
    </div>
  );
}

interface PlainAuthLayoutProps {
  /** Read out by screen readers only: the original page shows the tabs instead of a heading. Leave it out when the content brings its own. */
  title?: string;
  children: ReactNode;
  /** "New to the platform? Sign Up" under the form. */
  switchPrompt?: ReactNode;
  /** The result line, which the original page shows under the switch prompt. */
  status?: ReactNode;
}

/**
 * The original Log In / Register page: no card, the form straight on a plain
 * page at 560px, the logo above the tabs and the copyright line at the foot.
 */
export function PlainAuthLayout({ title, children, switchPrompt, status }: PlainAuthLayoutProps) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  return (
    <div className="relative bg-canvas-plain">
      {/* Floats in the corner so the form sits where the original page put it: centred, 40px clear of the edges. */}
      <header className="absolute end-0 top-0 p-4">
        <LanguageSwitch />
      </header>
      <main className="flex min-h-dvh items-center justify-center px-5 py-10">
        <div className="w-full max-w-130 py-8.5 min-[901px]:max-w-140">
          <div className="mb-6.5 flex justify-center">
            <AgencyLogo />
          </div>
          <AuthTabs />
          {title && <h1 className="sr-only">{title}</h1>}
          {children}
          {switchPrompt && (
            <p className="mt-6.5 text-center text-sm text-ink-muted">{switchPrompt}</p>
          )}
          <div className="mt-3.5 min-h-5.5 [&>p]:mt-0">{status}</div>
          <p className="mt-6.5 text-center text-[11px] font-bold tracking-[0.4px] text-ink-muted uppercase">
            {t("auth.copyright", { year: new Date().getFullYear(), name: agencyName })}
          </p>
        </div>
      </main>
    </div>
  );
}

/** The underlined link in the switch prompt, such as "Sign Up". */
export const switchLinkClass = "font-extrabold text-ink underline hover:text-brand";

/** The result line under a form: an error, or a success that says what happens next. */
export function FormStatus({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "mt-3.5 text-center text-[13px] leading-normal font-bold",
        kind === "error" ? "text-danger" : "text-success",
      )}
    >
      {children}
    </p>
  );
}
