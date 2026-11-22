import { useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { useCurrentUser, useSignOut } from "./use-session";

export function SignOutButton() {
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-2">
      <span dir="auto" className="hidden max-w-40 truncate text-sm text-ink-muted sm:inline">
        {user?.name}
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() =>
          signOut.mutate(undefined, {
            onSettled: () => void navigate({ to: "/sign-in", replace: true }),
          })
        }
      >
        <LogOut aria-hidden />
        {t("auth.signOut")}
      </Button>
    </div>
  );
}
