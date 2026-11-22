import { Link, Outlet } from "@tanstack/react-router";
import { LayoutGrid, Menu, Users, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";
import { useAgency } from "./agency-context";
import { LanguageSwitch } from "./language-switch";
import type { Permission } from "@cpsdesk/permissions";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { useCan } from "@/features/auth/use-session";

const NAV: { to: "/" | "/clients"; key: string; icon: typeof Users; permission?: Permission }[] = [
  { to: "/", key: "nav.overview", icon: LayoutGrid },
  { to: "/clients", key: "nav.clients", icon: Users, permission: "clients.details" },
];

/** Sidebar on the reading start side (right in Arabic, left in English), a drawer on phones. */
export function Shell() {
  const { t, i18n } = useTranslation();
  const agency = useAgency();
  const can = useCan();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const agencyName = i18n.language === "ar" ? (agency.nameAr ?? agency.name) : agency.name;

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside
        className={cn(
          "border-e border-line bg-surface p-4 max-md:fixed max-md:inset-y-0 max-md:start-0 max-md:z-30 max-md:w-64 max-md:transition-transform",
          !isMenuOpen && "max-md:-translate-x-full max-md:rtl:translate-x-full",
        )}
      >
        <div className="mb-8 flex items-center justify-between gap-2">
          <span className="truncate text-base font-semibold">{agencyName}</span>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={t("shell.closeMenu")}
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </Button>
        </div>
        <nav aria-label={t("nav.main")}>
          <ul className="space-y-1">
            {NAV.filter((item) => !item.permission || can(item.permission)).map(
              ({ to, key, icon: Icon }) => (
                <li key={to}>
                  <Link
                    to={to}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-control px-3 py-2 text-sm text-ink-muted hover:bg-brand-soft hover:text-ink"
                    activeProps={{
                      className: "bg-brand-soft font-medium !text-ink",
                      "aria-current": "page",
                    }}
                    activeOptions={{ exact: to === "/" }}
                  >
                    <Icon className="size-4" aria-hidden />
                    {t(key)}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
      </aside>

      {isMenuOpen && (
        <div
          className="fixed inset-0 z-20 bg-ink/30 md:hidden"
          aria-hidden
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="min-w-0">
        <header className="flex h-14 items-center justify-between gap-3 border-b border-line bg-surface px-4 md:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={t("shell.openMenu")}
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </Button>
          <span className="flex-1" />
          <LanguageSwitch />
          <SignOutButton />
        </header>
        <main className="mx-auto max-w-4xl px-4 py-8 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
