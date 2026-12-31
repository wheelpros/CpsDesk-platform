import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Input } from "./input";

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type">;

/*
 * Room for the toggle. The field is always left-to-right, so in Arabic, where the
 * toggle sits on the left, that is the field's own start. An icon takes the other side.
 */
const TOGGLE_ROOM = "pe-12 rtl:ps-12 rtl:pe-3.5";
const TOGGLE_AND_ICON_ROOM = "px-12";

/** A password field with a show/hide toggle at its end, as on the original portal. */
export function PasswordInput({ className, icon, ...props }: PasswordInputProps) {
  const { t } = useTranslation();
  const [isVisible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        type={isVisible ? "text" : "password"}
        dir="ltr"
        icon={icon}
        className={cn(icon ? TOGGLE_AND_ICON_ROOM : TOGGLE_ROOM, className)}
        {...props}
      />
      <button
        type="button"
        className="absolute inset-y-0 end-0 flex w-12 items-center justify-center rounded-e-control text-ink-muted hover:text-ink"
        aria-label={t(isVisible ? "auth.hidePassword" : "auth.showPassword")}
        aria-pressed={isVisible}
        onClick={() => setVisible((visible) => !visible)}
      >
        {isVisible ? (
          <EyeOff className="size-5" aria-hidden />
        ) : (
          <Eye className="size-5" aria-hidden />
        )}
      </button>
    </div>
  );
}
