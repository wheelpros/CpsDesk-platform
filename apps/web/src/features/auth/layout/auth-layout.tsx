import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { AgencyLogo } from "@/shared/agency/agency-logo";
import { CornerPreferences } from "@/shared/preferences/preferences";
import { usePageTitle } from "@/shared/hooks/use-page-title";
import { cn } from "@/shared/lib/cn";
import { AuthTabs } from "./auth-tabs";
import { LoginSlideshow } from "./login-slideshow";

interface AuthLayoutProps {
  title: string;
  titleIncludesAgency?: boolean;
  lede?: ReactNode;
  children?: ReactNode;
  /** Links under a divider at the bottom of the card, such as "Back to sign in". */
  footer?: ReactNode;
}

/**
 * The card every signed-out page shares, as on the original portal: the
 * agency's logo, a heading and its lede, the form, and the copyright line.
 */
export function AuthLayout({
  title,
  titleIncludesAgency,
  lede,
  children,
  footer,
}: AuthLayoutProps) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  usePageTitle(title, titleIncludesAgency);
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-canvas">
      <header className="flex justify-end p-4">
        <CornerPreferences />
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
  /** The phone's button that opens the form from the slideshow: "Log In" or "Register". */
  introAction: string;
  /** Skip the phone's slideshow, for a visit that arrives with something to say, such as an error. */
  formFirst?: boolean;
  children: ReactNode;
  /** "New to the platform? Sign Up" under the form. */
  switchPrompt?: ReactNode;
  /** The result line, which the original page shows under the switch prompt. */
  status?: ReactNode;
}

// Outlives the page, so switching between Log In and Register on a phone keeps the form open.
let formOpenedThisVisit = false;

/**
 * The original Log In / Register page: the form straight on a plain light page
 * at 560px, with the slideshow beside it. On a phone the slideshow comes first,
 * full screen, and the form waits behind a button.
 */
export function PlainAuthLayout({
  title,
  introAction,
  formFirst = false,
  children,
  switchPrompt,
  status,
}: PlainAuthLayoutProps) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  usePageTitle(title ?? introAction);
  const [formOpen, setFormOpen] = useState(formFirst || formOpenedThisVisit);
  const openForm = useMoveFocus<HTMLElement>(formOpen);
  const intro = useMoveFocus<HTMLButtonElement>(!formOpen);

  const showForm = (open: boolean) => {
    formOpenedThisVisit = open;
    setFormOpen(open);
  };

  return (
    <div className="relative bg-canvas-plain min-[901px]:grid min-[901px]:grid-cols-2">
      <header className="absolute end-0 top-0 z-30 p-4">
        <CornerPreferences />
      </header>
      {formOpen && (
        <button
          type="button"
          aria-label={t("loginSlides.back")}
          onClick={() => showForm(false)}
          className="fixed start-3.5 top-3.5 z-30 flex size-10 items-center justify-center rounded-nav text-brand hover:bg-tab-track min-[901px]:hidden"
        >
          <ArrowLeft aria-hidden className="size-5 rtl:rotate-180" />
        </button>
      )}
      <main
        id="auth-form"
        ref={openForm}
        tabIndex={-1}
        className={cn(
          "flex min-h-dvh items-center justify-center px-5 py-10 outline-none min-[901px]:col-start-2",
          !formOpen && "max-[900px]:hidden",
        )}
      >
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
      <LoginSlideshow
        className={cn(
          "min-[901px]:sticky min-[901px]:top-0 min-[901px]:col-start-1 min-[901px]:row-start-1",
          formOpen && "max-[900px]:hidden",
        )}
      />
      {!formOpen && (
        <button
          ref={intro}
          type="button"
          aria-controls="auth-form"
          onClick={() => showForm(true)}
          className="fixed inset-x-6 bottom-8.5 z-30 flex h-14 items-center justify-center rounded-lg bg-surface text-base font-bold text-ink min-[901px]:hidden"
        >
          {introAction}
        </button>
      )}
    </div>
  );
}

/** Focuses the element when `active` turns true, but not on arrival: where a phone visitor lands after opening or closing the form. */
function useMoveFocus<T extends HTMLElement>(active: boolean) {
  const ref = useRef<T>(null);
  const wasActive = useRef(active);
  useEffect(() => {
    if (active && !wasActive.current) ref.current?.focus();
    wasActive.current = active;
  }, [active]);
  return ref;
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
