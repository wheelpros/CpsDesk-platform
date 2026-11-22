import { useLocation } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import { useSidebar } from "@/shared/ui/sidebar";
import { LanguageButton } from "./language-button";
import { pageAt } from "./navigation";

/** On phones the sidebar is a drawer: this bar opens it and names the page. */
export function PhoneTopBar() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const { pathname } = useLocation();
  const { mode, isDrawerOpen, setDrawerOpen, drawerTriggerRef } = useSidebar();
  if (mode !== "drawer") return null;

  const page = pageAt(user, pathname);
  return (
    <header className="sticky top-0 z-30 flex h-14.5 items-center gap-2 border-b border-line bg-surface px-2.5">
      <Button
        ref={drawerTriggerRef}
        variant="ghost"
        size="icon"
        className="text-ink hover:bg-nav-hover"
        aria-label={t("shell.openMenu")}
        aria-haspopup="dialog"
        aria-expanded={isDrawerOpen}
        onClick={() => setDrawerOpen(true)}
      >
        <Menu className="size-6!" aria-hidden />
      </Button>
      <p className="min-w-0 flex-1 truncate text-base font-bold">{page && t(page.label)}</p>
      <LanguageButton className="me-1" />
    </header>
  );
}
