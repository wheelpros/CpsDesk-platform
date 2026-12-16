import type { ReactNode } from "react";
import { AgencyLogo } from "@/shared/agency/agency-logo";
import { usePageTitle } from "@/shared/hooks/use-page-title";
import { CornerPreferences } from "@/shared/preferences/preferences";
import { CopyrightLine } from "./copyright-line";
import { LoginSlideshow } from "./login-slideshow";

interface WelcomeLayoutProps {
  title: string;
  titleIncludesAgency?: boolean;
  lede?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}

/**
 * The Log In page's two columns for someone who arrives from an email with one
 * thing to do: no tabs, a heading of its own, and on a phone the content comes
 * straight away instead of the slideshow.
 */
export function WelcomeLayout({
  title,
  titleIncludesAgency,
  lede,
  children,
  footer,
}: WelcomeLayoutProps) {
  usePageTitle(title, titleIncludesAgency);
  return (
    <div className="relative bg-canvas-plain min-[901px]:grid min-[901px]:grid-cols-2">
      <header className="absolute end-0 top-0 z-30 p-4">
        <CornerPreferences />
      </header>
      <main className="flex min-h-dvh justify-center px-5 pt-20 pb-8 min-[901px]:col-start-2 min-[901px]:items-center min-[901px]:py-18">
        <div className="w-full max-w-110">
          <AgencyLogo />
          <h1 className="mt-7 text-[28px] leading-tight font-bold text-balance wrap-anywhere">
            {title}
          </h1>
          {lede && <div className="mt-2.5 text-[15px] leading-normal text-ink-muted">{lede}</div>}
          {children && <div className="mt-7">{children}</div>}
          {footer && <div className="mt-6 text-center text-sm text-ink-muted">{footer}</div>}
          <CopyrightLine />
        </div>
      </main>
      <LoginSlideshow className="max-[900px]:hidden min-[901px]:sticky min-[901px]:top-0 min-[901px]:col-start-1 min-[901px]:row-start-1" />
    </div>
  );
}
