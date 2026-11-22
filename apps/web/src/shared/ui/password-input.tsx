import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Input } from "./input";

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type">;

/** A password field with a show/hide toggle at its end, as on the original portal. */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const { t } = useTranslation();
  const [isVisible, setVisible] = useState(false);
  return (
    <div className="relative">
      {/* Both sides: the LTR field's own inline end is not the page's in Arabic. */}
      <Input
        type={isVisible ? "text" : "password"}
        dir="ltr"
        className={cn("px-12", className)}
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
