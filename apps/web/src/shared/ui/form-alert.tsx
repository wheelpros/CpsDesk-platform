import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface FormAlertProps {
  children: ReactNode;
  variant?: "banner" | "inline";
}

/** Use the inline variant when the surrounding dialog already groups the message. */
export function FormAlert({ children, variant = "banner" }: FormAlertProps) {
  return (
    <p
      role="alert"
      className={cn(
        "text-[13px] text-danger",
        variant === "banner" && "rounded-control bg-danger-soft px-4 py-3",
      )}
    >
      {children}
    </p>
  );
}
