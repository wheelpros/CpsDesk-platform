import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { CurrentUser, DemoAccount } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Combobox, type ComboboxOption } from "@/shared/ui/combobox";
import { toast } from "@/shared/ui/sonner";
import { demoAccountsQuery, demoApi } from "./demo-api";
import { useReloadOnLanguageChange } from "./use-reload-on-language-change";
import { viewAs } from "./view-as";

/** "Director", "Admin", … or "Client". */
function roleOf(person: Pick<CurrentUser, "kind" | "role">, t: TFunction): string {
  if (person.kind === "client") return t("shell.client");
  return person.role ? t(`roles.${person.role}`, { defaultValue: "" }) : "";
}

function toOption(account: DemoAccount, t: TFunction): ComboboxOption {
  return {
    value: account.id,
    label: account.name,
    description: account.email,
    hint: roleOf(account, t),
  };
}

/** Starts a session as another account, then shows the app fresh, as that person sees it. */
function useSwitchAccount() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: demoApi.switchTo,
    onSuccess: async (user) => {
      await navigate({ to: "/", replace: true });
      await viewAs(queryClient, user);
      toast.success(t("demo.switched", { name: isolate(user.name), role: roleOf(user, t) }));
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
}

/** Demo sites only: a bar above every page to view the app as any account. */
export function DemoSwitcher() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const accounts = useQuery(demoAccountsQuery);
  const switchAccount = useSwitchAccount();
  useReloadOnLanguageChange();
  const options = (accounts.data ?? [])
    .filter((account) => account.id !== user.id)
    .map((account) => toOption(account, t));

  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-panel border border-line bg-brand-soft px-4 py-2.5 text-sm text-ink">
      <span className="font-bold">{t("demo.viewingAs")}</span>
      <Combobox
        className="w-full tablet:w-72"
        options={options}
        placeholder={`${isolate(user.name)} · ${roleOf(user, t)}`}
        label={t("demo.switchLabel")}
        searchPlaceholder={t("demo.search")}
        emptyText={accounts.isError ? t("demo.loadFailed") : t("demo.empty")}
        disabled={switchAccount.isPending}
        onSelect={(option) => switchAccount.mutate(option.value)}
      />
    </div>
  );
}
