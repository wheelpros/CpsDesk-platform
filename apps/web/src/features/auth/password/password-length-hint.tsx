import { Circle, CircleCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { newPasswordField, PASSWORD_MIN_LENGTH } from "../fields";

/** The password's length rule, ticked off once the form would accept what was typed. */
export function PasswordLengthHint({ password }: { password: string }) {
  const { t } = useTranslation();
  const isMet = newPasswordField.safeParse(password).success;
  const Icon = isMet ? CircleCheck : Circle;
  return (
    <span role="status" className={cn("flex items-start gap-1.5", isMet && "text-success")}>
      <Icon aria-hidden className="mt-px size-3.5 shrink-0" />
      {isMet
        ? t("auth.passwordLongEnough")
        : t("auth.passwordHint", { count: PASSWORD_MIN_LENGTH })}
    </span>
  );
}
