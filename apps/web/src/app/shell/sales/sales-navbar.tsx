import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { NewDemoButton } from "@/features/sales/demos/create/new-demo-button";
import { AgencyLogo } from "@/shared/agency/agency-logo";
import { DropdownMenu, DropdownMenuTrigger } from "@/shared/ui/dropdown-menu";
import { AccountAvatar } from "../account-menu";
import { AccountMenuContent } from "../account-menu-content";
import { useShellCounts } from "../shell-queries";
import { deskPagesFor, firstDeskPage, worksAtDesk, type DeskPage } from "./sales-navigation";

/** Logo, pages and account in one floating bar. On a phone the pages take a row of their own. */
export function SalesNavbar() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  return (
    <header className="mx-auto mt-4 flex w-[min(100%-2rem,78.75rem)] flex-wrap items-center gap-x-8 gap-y-1 rounded-panel border border-line bg-surface py-2 ps-4 pe-3 shadow-tab tablet:mt-5 tablet:ps-6 tablet:pe-4">
      <Link to={firstDeskPage(user)} className="rounded-control">
        <AgencyLogo />
      </Link>
      <nav
        aria-label={t("nav.main")}
        className="mx-auto flex flex-wrap gap-x-8 max-tablet:order-last max-tablet:w-full"
      >
        {deskPagesFor(user).map((page) => (
          <PageLink key={page.to} page={page} />
        ))}
      </nav>
      <div className="flex items-center gap-3.5 max-tablet:ms-auto">
        {worksAtDesk(user) && <NewDemoButton />}
        <Account name={user.name} />
      </div>
    </header>
  );
}

function PageLink({ page }: { page: DeskPage }) {
  const { t } = useTranslation();
  const counts = useShellCounts();
  const waiting = page.badge ? (counts[page.badge] ?? 0) : 0;
  return (
    <Link
      to={page.to}
      className="flex min-h-11 items-center gap-2 border-b-2 border-transparent pt-1 font-heading text-sm font-medium hover:border-line aria-[current=page]:border-accent aria-[current=page]:font-semibold"
    >
      {t(page.label)}
      {waiting > 0 && (
        <span className="grid h-5 min-w-5 place-items-center rounded-sm bg-badge px-1.25 text-xs font-semibold text-badge-ink tabular-nums">
          {waiting}
        </span>
      )}
    </Link>
  );
}

function Account({ name }: { name: string }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={name}
        className="grid size-11 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-focus/30"
      >
        <AccountAvatar name={name} />
      </DropdownMenuTrigger>
      <AccountMenuContent side="bottom" align="end" className="min-w-62" />
    </DropdownMenu>
  );
}
