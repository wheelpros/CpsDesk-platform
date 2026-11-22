import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/app/agency-context";
import { LanguageSwitch } from "@/app/language-switch";
import { cn } from "@/shared/lib/cn";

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
          <AgencyMark />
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

/** The agency's name in its brand colour, where the original portal showed its logo. */
function AgencyMark() {
  const agencyName = useAgencyName();
  return (
    <div className="mb-6.5 flex justify-center">
      <span dir="auto" className="text-xl font-extrabold text-brand">
        {agencyName}
      </span>
    </div>
  );
}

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
