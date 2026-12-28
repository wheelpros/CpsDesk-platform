import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { errorMessage } from "@/shared/lib/error-message";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { demoAccountsQuery, demoApi } from "../demo-api";
import { accountLabel, roleKeyOf, roleName } from "./role-name";
import { useReloadOnLanguageChange } from "./use-reload-on-language-change";
import { viewAs } from "./view-as";

/** Starts a session as another role's account, then shows the app fresh, as that role sees it. */
function useSwitchAccount() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: demoApi.switchTo,
    onSuccess: async (user) => {
      await navigate({ to: "/", replace: true });
      await viewAs(queryClient, user);
      toast.success(t("demo.switched", { role: roleName(user, t) }));
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
}

/** Demo sites only: views the app as any role. */
export function DemoSwitcher() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const { data: accounts = [], isError } = useQuery(demoAccountsQuery);
  const switchAccount = useSwitchAccount();
  useReloadOnLanguageChange();
  const accountOf = (key: string) => accounts.find((account) => roleKeyOf(account) === key);
  const current = accountOf(roleKeyOf(user));

  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 tablet:w-auto">
      <span className="font-bold">{t("demo.viewingAs")}</span>
      <Select
        value={roleKeyOf(user)}
        disabled={switchAccount.isPending}
        onValueChange={(key) => switchAccount.mutate(accountOf(key)!.id)}
      >
        <SelectTrigger aria-label={t("demo.switchLabel")} className="bg-surface tablet:w-72">
          <SelectValue>{current ? accountLabel(current, t) : roleName(user, t)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {accounts.map((account) => (
            <SelectItem key={account.id} value={roleKeyOf(account)}>
              {accountLabel(account, t)}
            </SelectItem>
          ))}
          {isError && (
            <p className="px-2.5 py-2 text-[13px] text-ink-muted">{t("demo.loadFailed")}</p>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
